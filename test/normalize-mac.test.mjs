import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeMac } from '../dist/unifi.js'
import { parseDevices } from '../dist/presence.js'

test('normalizeMac accepts common formats', () => {
    assert.equal(normalizeMac('AA-BB-CC-DD-EE-FF'), 'aa:bb:cc:dd:ee:ff')
    assert.equal(normalizeMac('aabb.ccdd.eeff'), 'aa:bb:cc:dd:ee:ff')
    assert.equal(normalizeMac('aabbccddeeff'), 'aa:bb:cc:dd:ee:ff')
    assert.equal(normalizeMac(' AA:BB:CC:DD:EE:FF '), 'aa:bb:cc:dd:ee:ff')
})

test('normalizeMac rejects non-MACs', () => {
    assert.equal(normalizeMac('aa:bb:cc:dd:ee'), '')
    assert.equal(normalizeMac('Pastor-iPhone'), '')
    assert.equal(normalizeMac('aa:bb:cc:dd:ee:fg'), '')
})

test('parseDevices splits MACs from names', () => {
    assert.deepEqual(parseDevices('AA-BB-CC-DD-EE-FF; Pastor-iPhone\n  , aabb.ccdd.0001'), { macs: ['aa:bb:cc:dd:ee:ff', 'aa:bb:cc:dd:00:01'], names: ['pastor-iphone'] })
    assert.deepEqual(parseDevices(''), { macs: [], names: [] })
})
