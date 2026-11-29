import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findDevice } from '../dist/presence.js'

const clients = [
	{ mac: 'aa:bb:cc:00:00:01', name: '', hostname: '', ip: '', wired: false },
	{ mac: '02:00:00:00:00:02', name: 'Amy-Pixel', hostname: 'pixel-7', ip: '', wired: false },
	{ mac: '02:00:00:00:00:03', name: 'Office PC', hostname: 'BOB-LAPTOP', ip: '', wired: true },
]
const person = (macs, names) => ({ slot: 1, name: 'X', macs, names })

// Tests go below this line.
