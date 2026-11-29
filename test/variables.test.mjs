import { test } from 'node:test'
import assert from 'node:assert/strict'
import { variableValues, variableDefinitions } from '../dist/variables.js'

// A stand-in for the module instance: three people, statuses with no timestamps (so no clock text).
const STATUS = {
	1: { state: 'onsite', lastSeen: null, device: 'Tom-iPhone' },
	2: { state: 'offsite', lastSeen: null, device: '' },
	3: { state: 'unknown', lastSeen: null, device: '' },
}
const self = { people: [{ slot: 1, name: 'Tom' }, { slot: 2, name: 'Amy' }, { slot: 3, name: 'Bob' }], lastCheck: null, statusOf: (slot) => STATUS[slot] }

// Tests go below this line.
