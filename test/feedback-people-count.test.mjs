import { test, mock } from 'node:test'
import assert from 'node:assert/strict'

mock.module('@companion-module/base', {
	namedExports: {
		combineRgb: (r, g, b) => r * 65536 + g * 256 + b,
		splitRgb: (c) => ({ r: (c >> 16) & 255, g: (c >> 8) & 255, b: c & 255 }),
	},
})
const { getFeedbacks, GREEN, RED, GREY } = await import('../dist/feedbacks.js')

// A stand-in for the module instance: three people whose states the test can change.
const states = { 1: 'onsite', 2: 'offsite', 3: 'onsite' }
const self = {
	people: [{ slot: 1, name: 'Tom' }, { slot: 2, name: 'Amy' }, { slot: 3, name: 'Bob' }],
	connected: true,
	statusOf: (slot) => ({ state: states[slot], lastSeen: null, device: '' }),
}
const feedbacks = getFeedbacks(self)
const check = (id, options = {}, image) => feedbacks[id].callback({ options, image })

// Tests go below this line.

const set = (a, b, c) => { states[1] = a; states[2] = b; states[3] = c }

test('anyone on site', async (t) => {
	set('onsite', 'offsite', 'onsite')
	assert.equal(check('people_count', { when: 'any' }), true)
	set('offsite', 'offsite', 'offsite')
	assert.equal(check('people_count', { when: 'any' }), false)
	set('onsite', 'offsite', 'onsite')
	assert.equal(check('people_count', {}), true)
})

test('everyone on site', async (t) => {
	set('onsite', 'onsite', 'onsite')
	assert.equal(check('people_count', { when: 'all' }), true)
	set('onsite', 'offsite', 'onsite')
	assert.equal(check('people_count', { when: 'all' }), false)
})

test('nobody on site', async (t) => {
	set('offsite', 'offsite', 'offsite')
	assert.equal(check('people_count', { when: 'none' }), true)
	set('onsite', 'offsite', 'offsite')
	assert.equal(check('people_count', { when: 'none' }), false)
})

test('at least N', async (t) => {
	set('onsite', 'offsite', 'onsite')
	assert.equal(check('people_count', { when: 'atleast', count: 2 }), true)
	assert.equal(check('people_count', { when: 'atleast', count: 3 }), false)
})

test('always false while anyone is unknown', async (t) => {
	set('onsite', 'unknown', 'onsite')
	assert.equal(check('people_count', { when: 'any' }), false)
	assert.equal(check('people_count', { when: 'none' }), false)
})
