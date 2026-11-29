import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clientFromIntegration } from '../dist/unifi.js'

test('unnamed device: hostname drops the trailing MAC fragment', () => {
	assert.deepEqual(clientFromIntegration({ macAddress: 'AA-BB-CC-00-00-01', name: 'Judsons-iPad-4 14:4c', ipAddress: '10.0.0.9', type: 'WIRELESS' }), {
		mac: 'aa:bb:cc:00:00:01',
		name: 'Judsons-iPad-4 14:4c',
		hostname: 'Judsons-iPad-4',
		ip: '10.0.0.9',
		wired: false,
	})
})

test('wired device with an alias', () => {
	assert.deepEqual(clientFromIntegration({ macAddress: 'aa:bb:cc:00:00:02', name: 'Office PC', type: 'wired' }), {
		mac: 'aa:bb:cc:00:00:02',
		name: 'Office PC',
		hostname: 'Office PC',
		ip: '',
		wired: true,
	})
})

test('entries without a usable MAC are skipped', () => {
	assert.equal(clientFromIntegration({ macAddress: 'not-a-mac', name: 'x' }), null)
	assert.equal(clientFromIntegration({}), null)
})
