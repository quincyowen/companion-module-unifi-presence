import { parseDevices } from './presence.js';
export const MAX_PEOPLE = 24;
/** A minutes value from config, or the fallback when it is blank or not a number. */
function minutesOr(v, fallback) {
    if (v == null || String(v).trim() === '')
        return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
}
export function withDefaults(c) {
    const out = {
        ...c,
        host: (c.host || '').trim(),
        authMode: c.authMode === 'login' ? 'login' : 'apikey',
        username: c.username ?? '',
        site: (c.site || '').trim() || 'default',
        pollSec: Math.min(300, Math.max(5, Number(c.pollSec) || 15)),
        awayMin: Math.min(240, Math.max(0, minutesOr(c.awayMin, 10))),
        peopleCount: Math.min(MAX_PEOPLE, Math.max(1, Number(c.peopleCount) || 6)),
    };
    return out;
}
export function peopleFromConfig(c) {
    const people = [];
    for (let i = 1; i <= c.peopleCount; i++) {
        const name = String(c[`p${i}_name`] ?? '').trim();
        const devices = parseDevices(String(c[`p${i}_devices`] ?? ''));
        people.push({ slot: i, name: name || `Person ${i}`, ...devices });
    }
    return people;
}
export function getConfigFields() {
    const fields = [
        {
            type: 'static-text',
            id: 'info',
            width: 12,
            label: 'UniFi console',
            value: 'Enter the address of your UniFi console (e.g. the Dream Machine Pro SE at 192.168.1.1). ' +
                'The easiest way to connect is an API key: in UniFi Network click Integrations at the bottom of the left sidebar (older versions: Settings > Control Plane > Integrations) and create one. ' +
                'Username/password is for older Network versions and needs a local admin account (not a UI.com login).',
        },
        { type: 'textinput', id: 'host', label: 'Console address', width: 6, default: '192.168.1.1' },
        { type: 'textinput', id: 'site', label: 'Site name', width: 6, default: 'default', tooltip: 'Leave as "default" unless your console hosts several sites' },
        {
            type: 'dropdown',
            id: 'authMode',
            label: 'Connect with',
            width: 12,
            default: 'apikey',
            choices: [
                { id: 'apikey', label: 'API key (UniFi Network 9.0 or later)' },
                { id: 'login', label: 'Local admin username and password' },
            ],
        },
        { type: 'secret-text', id: 'apiKey', label: 'API key', width: 12, isVisibleExpression: `$(options:authMode) == 'apikey'` },
        { type: 'textinput', id: 'username', label: 'Username', width: 6, isVisibleExpression: `$(options:authMode) == 'login'` },
        { type: 'secret-text', id: 'password', label: 'Password', width: 6, isVisibleExpression: `$(options:authMode) == 'login'` },
        { type: 'number', id: 'pollSec', label: 'Check every (seconds)', width: 4, min: 5, max: 300, default: 15 },
        {
            type: 'number',
            id: 'awayMin',
            label: 'Show off site after not seen for (minutes)',
            width: 8,
            min: 0,
            max: 240,
            default: 10,
            tooltip: 'Phones briefly leave Wi-Fi while asleep. This delay stops buttons flickering red when someone is still in the building.',
        },
        {
            type: 'static-text',
            id: 'people_info',
            width: 12,
            label: 'People',
            value: 'For each person, list their devices separated by commas: MAC addresses (aa:bb:cc:dd:ee:ff) and/or the client name shown in UniFi. ' +
                'Use the MAC that UniFi shows for the phone on your Wi-Fi: phones use a private address per network. ' +
                'Run the "Log connected devices" action to list everything that is connected right now.',
        },
        { type: 'number', id: 'peopleCount', label: 'Number of people', width: 4, min: 1, max: MAX_PEOPLE, default: 6 },
    ];
    for (let i = 1; i <= MAX_PEOPLE; i++) {
        const isVisibleExpression = `$(options:peopleCount) >= ${i}`;
        fields.push({ type: 'textinput', id: `p${i}_name`, label: `Person ${i} name`, width: 4, default: '', isVisibleExpression }, { type: 'textinput', id: `p${i}_devices`, label: `Person ${i} devices`, width: 8, default: '', isVisibleExpression });
    }
    return fields;
}
//# sourceMappingURL=config.js.map