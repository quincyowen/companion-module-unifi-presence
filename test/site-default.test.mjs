import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withDefaults } from '../dist/config.js'

test('withDefaults site is default when site is trimmed space', () => {
    assert.equal(withDefaults({ site: '   ' }).site, 'default')
})

test('withDefaults site is default when site is empty string', () => {
    assert.equal(withDefaults({ site: '' }).site, 'default')
})

test('withDefaults site is default when site is not provided', () => {
    assert.equal(withDefaults({}).site, 'default')
})

test('withDefaults site is trimmed when site has spaces', () => {
    assert.equal(withDefaults({ site: ' main ' }).site, 'main')
})
