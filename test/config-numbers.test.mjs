import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withDefaults } from '../dist/config.js'

test('awayMin that is not a number falls back to 10', () => {
	assert.equal(withDefaults({ awayMin: 'abc' }).awayMin, 10)
	assert.equal(withDefaults({ awayMin: null }).awayMin, 10)
})

test('numeric strings are accepted', () => {
	assert.equal(withDefaults({ awayMin: '5' }).awayMin, 5)
	assert.equal(withDefaults({ pollSec: '30' }).pollSec, 30)
	assert.equal(withDefaults({ peopleCount: '3' }).peopleCount, 3)
})
