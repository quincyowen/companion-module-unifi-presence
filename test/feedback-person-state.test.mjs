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

states[1] = 'onsite'; states[2] = 'offsite'; states[3] = 'unknown';
test('on site feedback', () => {
    assert.equal(check('person_onsite', { person: '1' }), true);
    assert.equal(check('person_onsite', { person: '2' }), false);
});

states[1] = 'onsite'; states[2] = 'offsite'; states[3] = 'unknown';
test('off site feedback', () => {
    assert.equal(check('person_offsite', { person: '2' }), true);
    assert.equal(check('person_offsite', { person: '3' }), false);
});

states[1] = 'onsite'; states[2] = 'offsite'; states[3] = 'unknown';
test('unknown feedback', () => {
    assert.equal(check('person_unknown', { person: '3' }), true);
    assert.equal(check('person_unknown', { person: 1 }), false);
});

states[1] = 'onsite'; states[2] = 'offsite'; states[3] = 'unknown';
test('console reachable', () => {
    assert.equal(check('console_ok'), true);
});
