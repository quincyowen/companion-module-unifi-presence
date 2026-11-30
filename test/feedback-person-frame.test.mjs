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

// RGBA of pixel (x, y) in a buffer that is w pixels wide.
const px = (buf, w, x, y) => Array.from(buf.slice(4 * (y * w + x), 4 * (y * w + x) + 4))

// Tests go below this line.
