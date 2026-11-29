import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withDefaults, peopleFromConfig } from '../dist/config.js'

test('people come from the numbered config fields', () => {
	const c = withDefaults({ peopleCount: 3, p1_name: ' Pastor Tom ', p1_devices: 'AA-BB-CC-00-00-01, Tom-iPhone', p3_devices: 'aabb.cc00.0003' })
	assert.deepEqual(peopleFromConfig(c), [
		{ slot: 1, name: 'Pastor Tom', macs: ['aa:bb:cc:00:00:01'], names: ['tom-iphone'] },
		{ slot: 2, name: 'Person 2', macs: [], names: [] },
		{ slot: 3, name: 'Person 3', macs: ['aa:bb:cc:00:00:03'], names: [] },
	])
})

test('peopleCount limits the list', () => {
	assert.equal(peopleFromConfig(withDefaults({ peopleCount: 2, p3_name: 'Ignored' })).length, 2)
})
