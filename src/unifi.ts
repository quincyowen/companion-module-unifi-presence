import https from 'node:https'

/** One device currently connected to the UniFi network. */
export interface NetworkClient {
	mac: string // lower case, colon separated
	name: string // UniFi alias, or the device's own hostname
	hostname: string
	ip: string
	wired: boolean
}

export interface UnifiSettings {
	host: string
	authMode: 'apikey' | 'login'
	apiKey: string
	username: string
	password: string
	site: string
	timeoutMs?: number
}

interface HttpResult {
	status: number
	headers: Record<string, string | string[] | undefined>
	body: string
}

export class UnifiError extends Error {
	constructor(
		message: string,
		readonly status = 0,
	) {
		super(message)
	}
}

/**
 * Reads the connected-client list from a UniFi OS console (Dream Machine, Cloud Key Gen2+, Cloud Gateway).
 * - apikey: the official UniFi Network Integration API (Network 9.0+), key made under Settings > Control Plane > Integrations.
 * - login:  the console's internal API with a local admin username and password.
 */
export class UnifiClient {
	private s: UnifiSettings
	private siteId: string | null = null
	private cookie = ''
	private csrf = ''
	// The console uses a self-signed certificate.
	private agent = new https.Agent({ rejectUnauthorized: false, keepAlive: true })

	constructor(settings: UnifiSettings) {
		this.s = settings
	}

	setSettings(settings: UnifiSettings): void {
		this.s = settings
		this.siteId = null
		this.cookie = ''
		this.csrf = ''
	}

	destroy(): void {
		this.agent.destroy()
	}

	async getClients(): Promise<NetworkClient[]> {
		if (!this.s.host) throw new UnifiError('No console address set')
		return this.s.authMode === 'login' ? this.getClientsLogin() : this.getClientsApiKey()
	}

	// ---- Integration API (API key) ----

	private async getClientsApiKey(): Promise<NetworkClient[]> {
		if (!this.s.apiKey) throw new UnifiError('No API key set')
		const siteId = await this.resolveSiteId()
		const out: NetworkClient[] = []
		const limit = 200
		for (let offset = 0; offset < 10000; offset += limit) {
			const page = await this.getJson(`/proxy/network/integration/v1/sites/${encodeURIComponent(siteId)}/clients?offset=${offset}&limit=${limit}`)
			const data: any[] = Array.isArray(page?.data) ? page.data : []
			for (const c of data) {
				const mac = normalizeMac(c.macAddress ?? '')
				if (!mac) continue
				// Unnamed devices come back as "<hostname> <last 4 of MAC>", e.g. "Judsons-iPad-4 14:4c".
				const name = String(c.name ?? '')
				out.push({
					mac,
					name,
					hostname: name.replace(/\s+[0-9a-f]{2}:[0-9a-f]{2}$/i, ''),
					ip: String(c.ipAddress ?? ''),
					wired: String(c.type ?? '').toUpperCase() === 'WIRED',
				})
			}
			const total = Number(page?.totalCount ?? 0)
			if (data.length < limit || (total && offset + data.length >= total)) break
		}
		return out
	}

	private async resolveSiteId(): Promise<string> {
		if (this.siteId) return this.siteId
		const res = await this.getJson('/proxy/network/integration/v1/sites?limit=200')
		const sites: any[] = Array.isArray(res?.data) ? res.data : []
		const want = (this.s.site || 'default').trim().toLowerCase()
		const site =
			sites.find((x) => [x.id, x.internalReference, x.name].some((v) => String(v ?? '').toLowerCase() === want)) ??
			(sites.length === 1 ? sites[0] : undefined)
		if (!site) {
			const names = sites.map((x) => `${x.name} (${x.internalReference})`).join(', ')
			throw new UnifiError(`Site "${this.s.site}" not found. Sites on this console: ${names || 'none'}`)
		}
		this.siteId = String(site.id)
		return this.siteId
	}

	// ---- Internal API (username / password) ----

	private async getClientsLogin(): Promise<NetworkClient[]> {
		const site = encodeURIComponent((this.s.site || 'default').trim())
		const path = `/proxy/network/api/s/${site}/stat/sta`
		let res: any
		try {
			if (!this.cookie) await this.login()
			res = await this.getJson(path)
		} catch (e) {
			if (!(e instanceof UnifiError) || (e.status !== 401 && e.status !== 403)) throw e
			// Session expired: log in again once.
			await this.login()
			res = await this.getJson(path)
		}
		const data: any[] = Array.isArray(res?.data) ? res.data : []
		return data
			.map((c) => ({
				mac: normalizeMac(c.mac ?? ''),
				name: String(c.name || c.hostname || ''),
				hostname: String(c.hostname ?? ''),
				ip: String(c.ip ?? ''),
				wired: !!c.is_wired,
			}))
			.filter((c) => c.mac)
	}

	private async login(): Promise<void> {
		this.cookie = ''
		this.csrf = ''
		if (!this.s.username || !this.s.password) throw new UnifiError('Username and password are required')
		const body = JSON.stringify({ username: this.s.username, password: this.s.password, rememberMe: true })
		const res = await this.request('POST', '/api/auth/login', body)
		if (res.status !== 200) {
			throw new UnifiError(res.status === 401 || res.status === 403 ? 'Login rejected: check the username and password (use a local admin, not a UI.com account with 2FA)' : `Login failed (HTTP ${res.status})`, res.status)
		}
		const setCookie = res.headers['set-cookie']
		const cookies = (Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : []).map((c) => c.split(';')[0])
		this.cookie = cookies.join('; ')
		const csrf = res.headers['x-csrf-token'] ?? res.headers['x-updated-csrf-token']
		this.csrf = Array.isArray(csrf) ? csrf[0] : (csrf ?? '')
		if (!this.cookie) throw new UnifiError('Login succeeded but the console sent no session cookie')
	}

	// ---- HTTP ----

	private async getJson(path: string): Promise<any> {
		const res = await this.request('GET', path)
		if (res.status === 401 || res.status === 403) {
			const hint = this.s.authMode === 'apikey' ? 'API key rejected' : 'Not authorized'
			throw new UnifiError(`${hint} (HTTP ${res.status})`, res.status)
		}
		if (res.status === 404 && path.includes('/integration/')) {
			throw new UnifiError('This console has no Integration API (needs UniFi Network 9.0 or later). Update Network, or use username/password login.', 404)
		}
		if (res.status !== 200) throw new UnifiError(`HTTP ${res.status} from ${path}`, res.status)
		try {
			return JSON.parse(res.body)
		} catch {
			throw new UnifiError(`Unexpected (non-JSON) reply from ${path}`)
		}
	}

	private request(method: string, path: string, body?: string): Promise<HttpResult> {
		const { hostname, port } = parseHost(this.s.host)
		const headers: Record<string, string> = { Accept: 'application/json' }
		if (this.s.authMode === 'apikey') headers['X-API-KEY'] = this.s.apiKey
		if (this.cookie) headers.Cookie = this.cookie
		if (this.csrf) headers['X-CSRF-Token'] = this.csrf
		if (body !== undefined) {
			headers['Content-Type'] = 'application/json'
			headers['Content-Length'] = String(Buffer.byteLength(body))
		}
		return new Promise((resolve, reject) => {
			const req = https.request({ hostname, port, path, method, headers, agent: this.agent, timeout: this.s.timeoutMs ?? 8000 }, (res) => {
				const chunks: Buffer[] = []
				res.on('data', (c: Buffer) => chunks.push(c))
				res.on('end', () => {
					// The console rotates the CSRF token on some replies.
					const updated = res.headers['x-updated-csrf-token']
					if (typeof updated === 'string' && updated) this.csrf = updated
					resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') })
				})
			})
			req.on('timeout', () => req.destroy(new UnifiError(`No reply from ${hostname} (timed out)`)))
			req.on('error', (e: NodeJS.ErrnoException) => {
				if (e instanceof UnifiError) return reject(e)
				const why = e.code === 'ECONNREFUSED' ? 'connection refused' : e.code === 'EHOSTUNREACH' || e.code === 'ENETUNREACH' ? 'host unreachable' : e.message
				reject(new UnifiError(`Cannot reach ${hostname}: ${why}`))
			})
			if (body !== undefined) req.write(body)
			req.end()
		})
	}
}

export function parseHost(host: string): { hostname: string; port: number } {
	const h = host.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '')
	if (!h.startsWith('[') && (h.match(/:/g) ?? []).length > 1) return { hostname: h, port: 443 }
	const m = h.match(/^\[?([^\]]+?)\]?(?::(\d+))?$/)
	return { hostname: m?.[1] ?? h, port: m?.[2] ? Number(m[2]) : 443 }
}

/** "AA-BB-CC-DD-EE-FF", "aabb.ccdd.eeff" etc. -> "aa:bb:cc:dd:ee:ff", or '' if not a MAC address. */
export function normalizeMac(s: string): string {
	const hex = s.toLowerCase().replace(/[^0-9a-f]/g, '')
	if (hex.length !== 12 || !/^[0-9a-f:.\-\s]+$/i.test(s.trim())) return ''
	return hex.match(/../g)!.join(':')
}

/** One client from the Integration API's clients list, or null if it has no usable MAC. */
export function clientFromIntegration(c: any): NetworkClient | null {
	const mac = normalizeMac(c.macAddress ?? '')
	if (!mac) return null
	// Unnamed devices come back as "<hostname> <last 4 of MAC>", e.g. "Judsons-iPad-4 14:4c".
	const name = String(c.name ?? '')
	return {
		mac,
		name,
		hostname: name.replace(/\s+[0-9a-f]{2}:[0-9a-f]{2}$/i, ''),
		ip: String(c.ipAddress ?? ''),
		wired: String(c.type ?? '').toUpperCase() === 'WIRED',
	}
}
