import { test, mock, before, after } from 'node:test'
import assert from 'node:assert/strict'
import https from 'node:https'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

// ---- Fake Companion base so the real compiled module can run outside Companion ----
class FakeBase {
	label = 'presence'
	calls = { actions: null, feedbacks: null, presets: null, variableDefs: null, variables: {}, status: [], logs: [] }
	setActionDefinitions(d) { this.calls.actions = d }
	setFeedbackDefinitions(d) { this.calls.feedbacks = d }
	setPresetDefinitions(d) { this.calls.presets = d }
	setVariableDefinitions(d) { this.calls.variableDefs = d }
	setVariableValues(v) { Object.assign(this.calls.variables, v) }
	checkFeedbacks() {}
	updateStatus(s, m) { this.calls.status.push([s, m]) }
	log(level, msg) { this.calls.logs.push([level, msg]) }
}
mock.module('@companion-module/base', {
	namedExports: {
		InstanceBase: FakeBase,
		InstanceStatus: { Ok: 'ok', Connecting: 'connecting', ConnectionFailure: 'connection_failure', UnknownWarning: 'unknown_warning' },
		runEntrypoint() {},
		combineRgb: (r, g, b) => r * 65536 + g * 256 + b,
		splitRgb: (c) => ({ r: (c >> 16) & 255, g: (c >> 8) & 255, b: c & 255 }),
	},
})
const { PresenceInstance } = await import('../dist/main.js')
const { PresenceTracker, parseDevices } = await import('../dist/presence.js')
const { normalizeMac } = await import('../dist/unifi.js')

// ---- Mock UniFi OS console (HTTPS, self-signed) ----
const API_KEY = 'test-key'
const mockState = {
	connected: new Set(['aa:bb:cc:00:00:01', 'aa:bb:cc:00:00:03']),
	sessions: new Set(),
	requests: [],
}
// 250 unrelated clients so the API-key path has to page.
const filler = Array.from({ length: 250 }, (_, i) => `02:00:00:00:${String(Math.floor(i / 256)).padStart(2, '0')}:${(i % 256).toString(16).padStart(2, '0')}`)
const NAMES = { 'aa:bb:cc:00:00:01': 'Pastor-iPhone', 'aa:bb:cc:00:00:02': 'Exec-Pixel', 'aa:bb:cc:00:00:03': "Tom's iPhone" }
const connectedList = () => [...mockState.connected, ...filler]

function handler(req, res) {
	mockState.requests.push(`${req.method} ${req.url}`)
	const url = new URL(req.url, 'https://x')
	const json = (status, body, headers = {}) => {
		res.writeHead(status, { 'Content-Type': 'application/json', ...headers })
		res.end(JSON.stringify(body))
	}
	if (url.pathname.startsWith('/proxy/network/integration/')) {
		if (req.headers['x-api-key'] !== API_KEY) return json(401, { error: 'unauthorized' })
		if (url.pathname === '/proxy/network/integration/v1/sites') {
			return json(200, { offset: 0, limit: 200, count: 1, totalCount: 1, data: [{ id: 'site-uuid-1', internalReference: 'default', name: 'Default' }] })
		}
		if (url.pathname === '/proxy/network/integration/v1/sites/site-uuid-1/clients') {
			const offset = Number(url.searchParams.get('offset')), limit = Number(url.searchParams.get('limit'))
			const all = connectedList()
			const data = all.slice(offset, offset + limit).map((mac) => ({ type: 'WIRELESS', id: mac, name: mac.endsWith('03') ? `Toms-iPhone ${mac.slice(-5)}` : (NAMES[mac] ?? 'filler'), macAddress: mac.toUpperCase(), ipAddress: '10.0.0.5' }))
			return json(200, { offset, limit, count: data.length, totalCount: all.length, data })
		}
		return json(404, {})
	}
	if (url.pathname === '/api/auth/login' && req.method === 'POST') {
		let body = ''
		req.on('data', (c) => (body += c))
		req.on('end', () => {
			const b = JSON.parse(body)
			if (b.username !== 'admin' || b.password !== 'pw') return json(401, {})
			const tok = `tok${mockState.sessions.size + 1}`
			mockState.sessions.add(tok)
			json(200, { username: 'admin' }, { 'Set-Cookie': `TOKEN=${tok}; path=/; secure; httponly`, 'X-CSRF-Token': 'csrf1' })
		})
		return
	}
	if (url.pathname === '/proxy/network/api/s/default/stat/sta') {
		const tok = /TOKEN=(\w+)/.exec(req.headers.cookie ?? '')?.[1]
		if (!tok || !mockState.sessions.has(tok)) return json(401, { meta: { rc: 'error', msg: 'api.err.LoginRequired' } })
		return json(200, { meta: { rc: 'ok' }, data: connectedList().map((mac) => ({ mac, hostname: NAMES[mac] ?? 'filler', ip: '10.0.0.5', is_wired: false })) })
	}
	json(404, {})
}

let server, port
before(async () => {
	const dir = mkdtempSync(join(tmpdir(), 'unifi-test-'))
	execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-subj', '/CN=localhost', '-days', '1', '-keyout', join(dir, 'k.pem'), '-out', join(dir, 'c.pem')], { stdio: 'ignore' })
	server = https.createServer({ key: readFileSync(join(dir, 'k.pem')), cert: readFileSync(join(dir, 'c.pem')) }, handler)
	await new Promise((r) => server.listen(0, '127.0.0.1', r))
	port = server.address().port
})
after(() => { server?.closeAllConnections(); server?.close() })

const lastStatus = (inst) => inst.calls.status.at(-1)
async function waitFor(fn, ms = 4000) {
	const end = Date.now() + ms
	while (Date.now() < end) {
		if (await fn()) return
		await sleep(30)
	}
	throw new Error('timed out waiting for condition')
}
// API key mode: the console shows "Toms-iPhone 00:03"; people type the name without the suffix.
const authModeTomName = "toms-iphone, tom's iphone"
const cfg = (extra = {}) => ({
	host: `127.0.0.1:${port}`, authMode: 'apikey', site: 'default', pollSec: 5, awayMin: 10, peopleCount: 3,
	p1_name: 'Pastor Dave', p1_devices: 'AA-BB-CC-00-00-01',
	p2_name: 'Exec Director', p2_devices: 'aa:bb:cc:00:00:02, exec-ipad',
	p3_name: 'Tom', p3_devices: authModeTomName,
	...extra,
})

// ---- Pure logic ----
test('normalizeMac and parseDevices', () => {
	assert.equal(normalizeMac('AA-BB-CC-DD-EE-FF'), 'aa:bb:cc:dd:ee:ff')
	assert.equal(normalizeMac('aabb.ccdd.eeff'), 'aa:bb:cc:dd:ee:ff')
	assert.equal(normalizeMac('Pastor-iPhone'), '')
	assert.equal(normalizeMac('cafe babe dead'), 'ca:fe:ba:be:de:ad')
	assert.deepEqual(parseDevices('aa:bb:cc:dd:ee:ff, Pastor-iPhone ;\n'), { macs: ['aa:bb:cc:dd:ee:ff'], names: ['pastor-iphone'] })
})

test('tracker keeps someone on site through a short Wi-Fi drop, then marks them off site', () => {
	const t = new PresenceTracker([{ slot: 1, name: 'A', macs: ['aa:bb:cc:dd:ee:ff'], names: [] }], 10 * 60_000)
	const phone = { mac: 'aa:bb:cc:dd:ee:ff', name: 'A phone', hostname: '', ip: '', wired: false }
	const t0 = 1_000_000
	assert.equal(t.get(1, 60_000, t0).state, 'unknown')
	t.update([phone], t0)
	assert.equal(t.get(1, 60_000, t0).state, 'onsite')
	t.update([], t0 + 9 * 60_000)
	assert.equal(t.get(1, 60_000, t0 + 9 * 60_000).state, 'onsite')
	t.update([], t0 + 11 * 60_000)
	assert.equal(t.get(1, 60_000, t0 + 11 * 60_000).state, 'offsite')
	assert.equal(t.get(1, 60_000, t0 + 13 * 60_000).state, 'unknown', 'no successful poll for 2 minutes')
	// Never seen since start: off site straight away.
	const t2 = new PresenceTracker([{ slot: 1, name: 'A', macs: ['aa:bb:cc:dd:ee:ff'], names: [] }], 10 * 60_000)
	t2.update([], t0)
	assert.equal(t2.get(1, 60_000, t0).state, 'offsite')
})

// ---- Module against the mock console ----
test('API key: pages through clients and reports who is on site', async () => {
	const inst = new PresenceInstance()
	await inst.init(cfg(), true, { apiKey: API_KEY })
	await waitFor(() => lastStatus(inst)?.[0] === 'ok')
	const v = inst.calls.variables
	assert.equal(v.p1_status, 'On site')
	assert.equal(v.p2_status, 'Off site')
	assert.equal(v.p3_status, 'On site', 'matched by UniFi client name, case-insensitive')
	assert.equal(v.p3_device, 'Toms-iPhone 00:03', 'name without the MAC suffix matches')
	assert.equal(v.onsite_count, 2)
	assert.equal(v.onsite_names, 'Pastor Dave, Tom')
	assert.ok(mockState.requests.some((r) => r.includes('offset=200')), 'requested the second page')

	const fb = inst.calls.feedbacks
	assert.equal(fb.person_onsite.callback({ options: { person: '1' } }), true)
	assert.equal(fb.person_offsite.callback({ options: { person: '2' } }), true)
	assert.equal(fb.person_unknown.callback({ options: { person: '1' } }), false)
	const frame = fb.person_frame.callback({ options: { person: '1', thickness: 7, on: 0x009600, off: 0xbe0000, unknown: 0x464646 }, image: { width: 72, height: 72 } })
	assert.equal(frame.imageBuffer.length, 72 * 72 * 4)
	assert.deepEqual([...frame.imageBuffer.slice(0, 4)], [0, 150, 0, 255], 'corner is green')
	const mid = (36 * 72 + 36) * 4
	assert.equal(frame.imageBuffer[mid + 3], 0, 'centre is transparent so the photo shows')

	assert.equal(Object.keys(inst.calls.presets).length, 3 * 2 + 3)
	const count = (when, n) => fb.people_count.callback({ options: { when, count: n } })
	assert.deepEqual([count('any'), count('all'), count('none'), count('atleast', 2), count('atleast', 3)], [true, false, false, true, false], '2 of 3 on site')
	assert.equal(inst.calls.presets.bg_1.style.text, '$(presence:p1_name)')

	inst.logDevices()
	assert.ok(inst.calls.logs.some(([, m]) => m.includes('aa:bb:cc:00:00:01') && m.includes('Pastor-iPhone')))
	await inst.destroy()
})

test('API key: wrong key gives a clear error; a single-site console ignores the site name', async () => {
	const inst = new PresenceInstance()
	await inst.init(cfg(), true, { apiKey: 'nope' })
	await waitFor(() => lastStatus(inst)?.[0] === 'connection_failure')
	assert.match(lastStatus(inst)[1], /API key rejected/)
	assert.equal(inst.calls.variables.p1_status, 'Unknown')
	assert.equal(inst.calls.feedbacks.people_count.callback({ options: { when: 'none' } }), false, 'nobody-on-site stays off while unknown')
	await inst.configUpdated(cfg({ site: 'Campus 2' }), { apiKey: API_KEY })
	await waitFor(() => lastStatus(inst)?.[0] === 'ok')
	assert.equal(inst.calls.variables.p1_status, 'On site')
	await inst.destroy()
})

test('username/password: logs in, and logs in again when the session expires', async () => {
	const inst = new PresenceInstance()
	await inst.init(cfg({ authMode: 'login', username: 'admin' }), true, { password: 'pw' })
	await waitFor(() => lastStatus(inst)?.[0] === 'ok')
	assert.equal(inst.calls.variables.p1_status, 'On site')
	assert.equal(inst.calls.variables.p3_status, 'On site', 'matched by hostname')
	mockState.sessions.clear()
	mockState.connected.add('aa:bb:cc:00:00:02')
	inst.refreshNow()
	await waitFor(() => inst.calls.variables.p2_status === 'On site')
	assert.equal(lastStatus(inst)[0], 'ok')
	mockState.connected.delete('aa:bb:cc:00:00:02')
	await inst.destroy()
})

test('unreachable console: connection failure status', async () => {
	const inst = new PresenceInstance()
	await inst.init(cfg({ host: '127.0.0.1:1' }), true, { apiKey: API_KEY })
	await waitFor(() => lastStatus(inst)?.[0] === 'connection_failure')
	assert.match(lastStatus(inst)[1], /Cannot reach 127\.0\.0\.1: connection refused/)
	assert.equal(inst.calls.feedbacks.console_ok.callback(), false)
	await inst.destroy()
})

test('person with no devices gives a warning status', async () => {
	const inst = new PresenceInstance()
	await inst.init(cfg({ peopleCount: 4, p4_name: 'New Hire' }), true, { apiKey: API_KEY })
	await waitFor(() => lastStatus(inst)?.[0] === 'unknown_warning')
	assert.match(lastStatus(inst)[1], /1 person has no devices listed/)
	await inst.destroy()
})
