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

test('matches by MAC', () => {
    assert.deepEqual(findDevice(person(['aa:bb:cc:00:00:01'], []), clients), clients[0])
})

test('matches the UniFi name, ignoring case', () => {
    assert.deepEqual(findDevice(person([], ['amy-pixel']), clients), clients[1])
})

test('matches the hostname, ignoring case', () => {
    assert.deepEqual(findDevice(person([], ['bob-laptop']), clients), clients[2])
})

test('a person with no devices matches nothing, even unnamed clients', () => {
    assert.equal(findDevice(person([], []), clients), undefined)
})

test('unknown name matches nothing', () => {
    assert.equal(findDevice(person([], ['carol-phone']), clients), undefined)
})
