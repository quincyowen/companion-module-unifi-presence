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
