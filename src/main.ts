import { InstanceBase, InstanceStatus, runEntrypoint, type SomeCompanionConfigField } from '@companion-module/base'
import { getConfigFields, peopleFromConfig, withDefaults, type Config, type Secrets } from './config.js'
import { UnifiClient, type NetworkClient, type UnifiSettings } from './unifi.js'
import { PresenceTracker, type Person, type PersonStatus } from './presence.js'
import { getActions } from './actions.js'
import { getFeedbacks } from './feedbacks.js'
import { getPresets } from './presets.js'
import { variableDefinitions, variableValues } from './variables.js'

export class PresenceInstance extends InstanceBase<Config, Secrets> {
	config!: Config
	people: Person[] = []
	connected = false
	lastCheck: number | null = null

	private secrets: Secrets = {}
	private client!: UnifiClient
	private tracker!: PresenceTracker
	private clients: NetworkClient[] = []
	private timer: NodeJS.Timeout | undefined
	private destroyed = false
	private polling = false
	private lastStatus = ''
	private signature = ''

	async init(config: Config, _isFirstInit: boolean, secrets: Secrets): Promise<void> {
		this.applyConfig(config, secrets)
		this.client = new UnifiClient(this.settings())
		this.tracker = new PresenceTracker(this.people, this.config.awayMin * 60_000)
		this.rebuildDefinitions()
		this.updateStatus(InstanceStatus.Connecting)
		void this.poll()
	}

	async destroy(): Promise<void> {
		this.destroyed = true
		if (this.timer) clearTimeout(this.timer)
		this.client?.destroy()
	}

	async configUpdated(config: Config, secrets: Secrets): Promise<void> {
		this.applyConfig(config, secrets)
		this.client.setSettings(this.settings())
		this.tracker.setPeople(this.people)
		this.tracker.awayMs = this.config.awayMin * 60_000
		this.rebuildDefinitions()
		this.refreshNow()
	}

	getConfigFields(): SomeCompanionConfigField[] {
		return getConfigFields()
	}

	statusOf(slot: number): PersonStatus {
		// Unknown once checks have failed for three intervals (at least a minute).
		const staleMs = Math.max(60_000, this.config.pollSec * 3000)
		return this.tracker.get(slot, staleMs)
	}

	refreshNow(): void {
		if (this.destroyed) return
		if (this.timer) clearTimeout(this.timer)
		void this.poll()
	}

	logDevices(): void {
		if (!this.connected) {
			this.log('warn', 'Not connected to the UniFi console yet, so there is no device list')
			return
		}
		const rows = [...this.clients].sort((a, b) => (a.name || a.mac).localeCompare(b.name || b.mac))
		this.log('info', `${rows.length} connected devices:`)
		for (const c of rows) this.log('info', `${c.mac}  ${c.name || '(no name)'}  ${c.ip}${c.wired ? '  wired' : ''}`)
	}

	private applyConfig(config: Config, secrets: Secrets): void {
		this.config = withDefaults(config)
		this.secrets = secrets ?? {}
		this.people = peopleFromConfig(this.config)
	}

	private settings(): UnifiSettings {
		return {
			host: this.config.host,
			authMode: this.config.authMode,
			apiKey: (this.secrets.apiKey ?? '').trim(),
			username: this.config.username,
			password: this.secrets.password ?? '',
			site: this.config.site,
		}
	}

	private async poll(): Promise<void> {
		if (this.destroyed || this.polling) return
		this.polling = true
		try {
			this.clients = await this.client.getClients()
			this.lastCheck = Date.now()
			this.tracker.update(this.clients, this.lastCheck)
			this.connected = true
			const unmatched = this.people.filter((p) => !p.macs.length && !p.names.length).length
			if (unmatched) this.setStatus(InstanceStatus.UnknownWarning, `${unmatched} ${unmatched === 1 ? 'person has' : 'people have'} no devices listed`)
			else this.setStatus(InstanceStatus.Ok)
		} catch (e) {
			this.connected = false
			this.setStatus(InstanceStatus.ConnectionFailure, (e as Error).message)
		} finally {
			this.polling = false
		}
		this.pushState()
		if (!this.destroyed) this.timer = setTimeout(() => void this.poll(), this.config.pollSec * 1000)
	}

	private pushState(): void {
		this.setVariableValues(variableValues(this))
		this.checkFeedbacks('person_onsite', 'person_offsite', 'person_unknown', 'person_frame', 'console_ok')
	}

	private setStatus(status: InstanceStatus, message?: string): void {
		const key = `${status}|${message ?? ''}`
		if (key === this.lastStatus) return
		this.lastStatus = key
		if (status === InstanceStatus.ConnectionFailure && message) this.log('error', message)
		this.updateStatus(status, message ?? null)
	}

	private rebuildDefinitions(): void {
		const sig = JSON.stringify(this.people.map((p) => [p.slot, p.name]))
		if (sig === this.signature) return
		this.signature = sig
		this.setActionDefinitions(getActions(this))
		this.setFeedbackDefinitions(getFeedbacks(this))
		this.setPresetDefinitions(getPresets(this))
		this.setVariableDefinitions(variableDefinitions(this))
	}
}

runEntrypoint(PresenceInstance, [])
