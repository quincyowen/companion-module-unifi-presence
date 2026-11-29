import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withDefaults, MAX_PEOPLE } from '../dist/config.js'

test('withDefaults default values', () => {
    assert.deepEqual(withDefaults({}), { host: '', authMode: 'apikey', username: '', site: 'default', pollSec: 15, awayMin: 10, peopleCount: 6 })
})

test('withDefaults with provided values', () => {
    assert.deepEqual(withDefaults({ host: ' 192.168.1.1 ', site: 'church', authMode: 'login', pollSec: 1, awayMin: -5, peopleCount: 30 }), { host: '192.168.1.1', site: 'church', authMode: 'login', pollSec: 5, awayMin: 0, peopleCount: 24, username: '' })
})

test('withDefaults clamping values', () => {
    assert.equal(withDefaults({ pollSec: 999 }).pollSec, 300)
    assert.equal(withDefaults({ awayMin: 500 }).awayMin, 240)
    assert.equal(withDefaults({ awayMin: 0 }).awayMin, 0)
    assert.equal(withDefaults({ peopleCount: 0 }).peopleCount, 6)
    assert.equal(withDefaults({ authMode: 'foo' }).authMode, 'apikey')
})

test('MAX_PEOPLE value', () => {
    assert.equal(MAX_PEOPLE, 24)
})
