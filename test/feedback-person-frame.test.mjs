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

const opts = { person: '1', thickness: 7, on: GREEN, off: RED, unknown: GREY }

test('frame scales with a 144 px button', async (t) => {
	const r = check('person_frame', opts, { width: 144, height: 144 });
	assert.equal(r.imageBuffer.length, 82944);
	assert.deepEqual(px(r.imageBuffer, 144, 13, 13), [0, 150, 0, 255]);
	assert.deepEqual(px(r.imageBuffer, 144, 14, 14), [0, 0, 0, 0]);
	assert.deepEqual(r.imageBufferPosition, { x: 0, y: 0, width: 144, height: 144 });
	assert.deepEqual(r.imageBufferEncoding, { pixelFormat: 'RGBA' });
});

test('off site is red and 72 px is the default size', async (t) => {
	const r = check('person_frame', { ...opts, person: '2' });
	assert.equal(r.imageBuffer.length, 20736);
	assert.deepEqual(px(r.imageBuffer, 72, 6, 6), [190, 0, 0, 255]);
	assert.deepEqual(px(r.imageBuffer, 72, 7, 7), [0, 0, 0, 0]);
});

test('unknown is grey and thickness 0 falls back to 7', async (t) => {
	states[3] = 'unknown';
	const r = check('person_frame', { ...opts, person: '3', thickness: 0 }, { width: 72, height: 36 });
	assert.deepEqual(px(r.imageBuffer, 72, 3, 3), [70, 70, 70, 255]);
	assert.deepEqual(px(r.imageBuffer, 72, 4, 4), [0, 0, 0, 0]);
});
