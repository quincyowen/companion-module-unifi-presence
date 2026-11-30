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

test('values for three people', () => {
    assert.deepEqual(variableValues(self), { p1_name: 'Tom', p1_status: 'On site', p1_onsite: true, p1_last_seen: '-', p1_device: 'Tom-iPhone', p2_name: 'Amy', p2_status: 'Off site', p2_onsite: false, p2_last_seen: '-', p2_device: '-', p3_name: 'Bob', p3_status: 'Unknown', p3_onsite: false, p3_last_seen: '-', p3_device: '-', onsite_count: 1, offsite_count: 1, people_count: 3, onsite_names: 'Tom', last_check: '-' })
})

test('nobody configured', () => {
    assert.deepEqual(variableValues({ people: [], lastCheck: null, statusOf: () => null }), { onsite_count: 0, offsite_count: 0, people_count: 0, onsite_names: '-', last_check: '-' })
})

test('five definitions per person plus five shared ones', () => {
    const defs = variableDefinitions(self)
    assert.equal(defs.length, 20)
    assert.equal(defs[0].variableId, 'onsite_count')
    assert.equal(defs[5].variableId, 'p1_name')
})
