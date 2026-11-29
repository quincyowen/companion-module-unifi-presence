import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PresenceTracker } from '../dist/presence.js'

test('tracker states over time', () => {
    const people = [{ slot: 1, name: 'Tom', macs: ['aa:bb:cc:00:00:01'], names: [] }, { slot: 2, name: 'Amy', macs: [], names: ['amy-pixel'] }]
    const t = new PresenceTracker(people, 60000)
    const clients = [{ mac: 'aa:bb:cc:00:00:01', name: 'Tom-iPhone', hostname: '', ip: '10.0.0.5', wired: false }, { mac: '02:00:00:00:00:09', name: '', hostname: 'AMY-PIXEL', ip: '10.0.0.6', wired: false }]

    assert.deepEqual(t.get(1, 30000, 1000), { state: 'unknown', lastSeen: null, device: '' })
    t.update(clients, 100000)
    assert.deepEqual(t.get(1, 30000, 100000), { state: 'onsite', lastSeen: 100000, device: 'Tom-iPhone' })
    assert.deepEqual(t.get(2, 30000, 100000), { state: 'onsite', lastSeen: 100000, device: '02:00:00:00:00:09' })
    assert.deepEqual(t.get(1, 30000, 140000), { state: 'unknown', lastSeen: 100000, device: 'Tom-iPhone' })
    t.update([], 150000)
    assert.deepEqual(t.get(1, 30000, 150000), { state: 'onsite', lastSeen: 100000, device: 'Tom-iPhone' })
    t.update([], 170000)
    assert.deepEqual(t.get(1, 30000, 170000), { state: 'offsite', lastSeen: 100000, device: 'Tom-iPhone' })
    t.setPeople([{ slot: 1, name: 'Tom', macs: ['aa:bb:cc:00:00:99'], names: [] }, people[1]])
    assert.deepEqual(t.get(1, 30000, 170000), { state: 'unknown', lastSeen: null, device: '' })
    assert.deepEqual(t.get(2, 30000, 170000), { state: 'offsite', lastSeen: 100000, device: '02:00:00:00:00:09' })
})
