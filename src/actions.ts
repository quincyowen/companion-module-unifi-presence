import type { CompanionActionDefinitions } from '@companion-module/base'
import type { PresenceInstance } from './main.js'

export function getActions(self: PresenceInstance): CompanionActionDefinitions {
	return {
		refresh: {
			name: 'Check now',
			options: [],
			callback: () => self.refreshNow(),
		},
		log_devices: {
			name: 'Log connected devices (to find MAC addresses)',
			description: 'Writes every device currently connected to the network to the connection log.',
			options: [],
			callback: () => self.logDevices(),
		},
	}
}
