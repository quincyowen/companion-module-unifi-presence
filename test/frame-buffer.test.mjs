import { test, mock } from 'node:test'
import assert from 'node:assert/strict'

mock.module('@companion-module/base', {
	namedExports: {
		combineRgb: (r, g, b) => r * 65536 + g * 256 + b,
		splitRgb: (c) => ({ r: (c >> 16) & 255, g: (c >> 8) & 255, b: c & 255 }),
	},
})
const { frameBuffer, RED } = await import('../dist/feedbacks.js')

// RGBA of pixel (x, y) in a buffer that is w pixels wide.
const px = (buf, w, x, y) => Array.from(buf.slice(4 * (y * w + x), 4 * (y * w + x) + 4))

// Tests go below this line.

test('one pixel frame on a 4x3 image', () => {
	const b = frameBuffer(4, 3, 1, RED);
	assert.equal(b.length, 48);
	assert.deepEqual(px(b, 4, 0, 0), [190, 0, 0, 255]);
	assert.deepEqual(px(b, 4, 1, 1), [0, 0, 0, 0]);
	assert.deepEqual(px(b, 4, 2, 1), [0, 0, 0, 0]);
	assert.deepEqual(px(b, 4, 3, 1), [190, 0, 0, 255]);
	assert.deepEqual(px(b, 4, 1, 2), [190, 0, 0, 255]);
});

test('thickness 0 draws nothing', () => {
	assert(frameBuffer(2, 2, 0, RED).every((v) => v === 0));
});

test('a thick frame fills a small image', () => {
	assert.deepEqual(px(frameBuffer(4, 4, 2, RED), 4, 1, 1), [190, 0, 0, 255]);
});
