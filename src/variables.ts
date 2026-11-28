import type { CompanionVariableDefinition, CompanionVariableValues } from '@companion-module/base'
import type { PresenceInstance } from './main.js'

const LABEL = { onsite: 'On site', offsite: 'Off site', unknown: 'Unknown' }

export function variableDefinitions(self: PresenceInstance): CompanionVariableDefinition[] {
	const defs: CompanionVariableDefinition[] = [
		{ variableId: 'onsite_count', name: 'Number of people on site' },
		{ variableId: 'offsite_count', name: 'Number of people off site' },
		{ variableId: 'people_count', name: 'Number of people tracked' },
		{ variableId: 'onsite_names', name: 'Names of people on site' },
		{ variableId: 'last_check', name: 'Time of the last successful check' },
	]
	for (const p of self.people) {
		const n = `p${p.slot}`
		defs.push(
			{ variableId: `${n}_name`, name: `Person ${p.slot} name` },
			{ variableId: `${n}_status`, name: `${p.name}: status (On site / Off site / Unknown)` },
			{ variableId: `${n}_onsite`, name: `${p.name}: on site (true / false)` },
			{ variableId: `${n}_last_seen`, name: `${p.name}: time last seen` },
			{ variableId: `${n}_device`, name: `${p.name}: device last seen` },
		)
	}
	return defs
}

const clock = (t: number | null) => (t === null ? '-' : new Date(t).toTimeString().slice(0, 5))

export function variableValues(self: PresenceInstance): CompanionVariableValues {
	const v: CompanionVariableValues = {}
	const onsite: string[] = []
	let offsite = 0
	for (const p of self.people) {
		const st = self.statusOf(p.slot)
		const n = `p${p.slot}`
		v[`${n}_name`] = p.name
		v[`${n}_status`] = LABEL[st.state]
		v[`${n}_onsite`] = st.state === 'onsite'
		v[`${n}_last_seen`] = clock(st.lastSeen)
		v[`${n}_device`] = st.device || '-'
		if (st.state === 'onsite') onsite.push(p.name)
		if (st.state === 'offsite') offsite++
	}
	v.onsite_count = onsite.length
	v.offsite_count = offsite
	v.people_count = self.people.length
	v.onsite_names = onsite.join(', ') || '-'
	v.last_check = clock(self.lastCheck)
	return v
}
