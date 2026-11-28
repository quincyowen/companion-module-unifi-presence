import { normalizeMac } from './unifi.js';
/** "aa:bb:cc:dd:ee:ff, Pastor-iPhone" -> MACs and client names. */
export function parseDevices(text) {
    const macs = [];
    const names = [];
    for (const part of text.split(/[,;\n]/)) {
        const t = part.trim();
        if (!t)
            continue;
        const mac = normalizeMac(t);
        if (mac)
            macs.push(mac);
        else
            names.push(t.toLowerCase());
    }
    return { macs, names };
}
export function findDevice(p, clients) {
    return clients.find((c) => p.macs.includes(c.mac) || (p.names.length > 0 && (p.names.includes(c.name.toLowerCase()) || p.names.includes(c.hostname.toLowerCase()))));
}
/**
 * Tracks who is on site across polls. Phones drop off Wi-Fi while asleep, so someone only
 * turns "off site" after none of their devices has been seen for `awayMs`.
 */
export class PresenceTracker {
    people;
    awayMs;
    status = new Map();
    lastPollOk = null;
    constructor(people, awayMs) {
        this.people = people;
        this.awayMs = awayMs;
    }
    setPeople(people) {
        // Forget history for slots whose devices changed.
        const keep = new Map(this.people.map((p) => [p.slot, JSON.stringify([p.macs, p.names])]));
        for (const p of people) {
            if (keep.get(p.slot) !== JSON.stringify([p.macs, p.names]))
                this.status.delete(p.slot);
        }
        this.people = people;
    }
    update(clients, now = Date.now()) {
        this.lastPollOk = now;
        for (const p of this.people) {
            const dev = findDevice(p, clients);
            const prev = this.status.get(p.slot);
            if (dev) {
                this.status.set(p.slot, { state: 'onsite', lastSeen: now, device: dev.name || dev.mac });
            }
            else {
                const lastSeen = prev?.lastSeen ?? null;
                const away = lastSeen === null || now - lastSeen > this.awayMs;
                this.status.set(p.slot, { state: away ? 'offsite' : 'onsite', lastSeen, device: prev?.device ?? '' });
            }
        }
    }
    /** After `staleMs` without a successful poll, report everyone as unknown rather than guess. */
    get(slot, staleMs, now = Date.now()) {
        const st = this.status.get(slot);
        if (!st || this.lastPollOk === null || now - this.lastPollOk > staleMs) {
            return { state: 'unknown', lastSeen: st?.lastSeen ?? null, device: st?.device ?? '' };
        }
        return st;
    }
}
//# sourceMappingURL=presence.js.map