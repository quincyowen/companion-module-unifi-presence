import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { UnifiClient } from '../dist/unifi.js'

const src = readFileSync(new URL('../src/unifi.ts', import.meta.url), 'utf8')
const loop = src.slice(src.indexOf('private async getClientsApiKey'), src.indexOf('private async resolveSiteId'))

test('API-key client loop uses clientFromIntegration', () => {
	assert.match(loop, /const client = clientFromIntegration\(c\)/)
	assert.match(loop, /if \(client\) out\.push\(client\)/)
	assert.doesNotMatch(loop, /normalizeMac\(/)
})

test('the Integration API conversion lives in one place', () => {
	assert.equal(src.split("String(c.type ?? '').toUpperCase() === 'WIRED'").length - 1, 1)
})

test('getClientsApiKey still converts and skips clients without a MAC', async () => {
	const c = new UnifiClient({ host: 'x', authMode: 'apikey', apiKey: 'k', username: '', password: '', site: 'default' })
	c.resolveSiteId = async () => 'site1'
	c.getJson = async () => ({ totalCount: 3, data: [
		{ macAddress: 'AA-BB-CC-00-00-01', name: 'Judsons-iPad-4 14:4c', ipAddress: '10.0.0.9', type: 'WIRELESS' },
		{ name: 'no mac' },
		{ macAddress: 'aa:bb:cc:00:00:02', name: 'Office PC', type: 'wired' },
	] })
	assert.deepEqual(await c.getClientsApiKey(), [
		{ mac: 'aa:bb:cc:00:00:01', name: 'Judsons-iPad-4 14:4c', hostname: 'Judsons-iPad-4', ip: '10.0.0.9', wired: false },
		{ mac: 'aa:bb:cc:00:00:02', name: 'Office PC', hostname: 'Office PC', ip: '', wired: true },
	])
})
