import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseHost } from '../dist/unifi.js'

test('IPv4 and names, with or without scheme, path and port', () => {
	assert.deepEqual(parseHost('192.168.1.1'), { hostname: '192.168.1.1', port: 443 })
	assert.deepEqual(parseHost('https://192.168.1.1/'), { hostname: '192.168.1.1', port: 443 })
	assert.deepEqual(parseHost('192.168.1.1:8443'), { hostname: '192.168.1.1', port: 8443 })
	assert.deepEqual(parseHost('HTTP://unifi.local:8443/network/default'), { hostname: 'unifi.local', port: 8443 })
})

test('IPv6 in brackets', () => {
	assert.deepEqual(parseHost('[fe80::1]:8443'), { hostname: 'fe80::1', port: 8443 })
	assert.deepEqual(parseHost('[::1]'), { hostname: '::1', port: 443 })
})

test('bare IPv6 is not split into host and port', () => {
	assert.deepEqual(parseHost('fe80::1'), { hostname: 'fe80::1', port: 443 })
	assert.deepEqual(parseHost(' fd00::10 '), { hostname: 'fd00::10', port: 443 })
})
