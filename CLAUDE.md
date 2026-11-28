# Project: Bitfocus Companion module "UniFi Presence"

Owner: Judson Bartels (Quincy Owen Solutions / Sound.Church). Same structure as his Wirecast module (../companion-module-telestream-wirecast): TypeScript, `@companion-module/base` ~1.14, Node 22, fake-base tests.

## What it does
Polls the UniFi console (Dream Machine Pro SE) for connected clients and turns each key person's button green (on site) / red (off site) / grey (console unreachable). People are config slots p1..p24 with a name and a comma list of MACs and/or UniFi client names.

## Facts and decisions
- API key mode: Integration API, header `X-API-KEY`, `GET /proxy/network/integration/v1/sites` then `/sites/{id}/clients?offset&limit=200`. Needs Network 9.0+. A console with one site uses it whatever the site name.
- Login mode: `POST /api/auth/login` (cookie TOKEN + X-CSRF-Token), `GET /proxy/network/api/s/{site}/stat/sta`, re-login once on 401/403.
- API key and password are `secret-text` fields (secrets store).
- Off-site delay (default 10 min) because phones sleep off Wi-Fi; status goes Unknown after max(60 s, 3 polls) without a successful check.
- Phones use per-network private MACs; iPhone "Rotating" private address breaks matching. HELP.md covers it.
- Frame feedback draws an RGBA border via imageBuffer over a full-size photo; background presets rely on photos with transparency.

## Status
- 0.1.1: verified on 2026-10-22 against the real Sound.Church UDM Pro SE ("SoundChurch Dream Machine SE", 192.168.1.1, reached from the dev Mac over Site Magic; the dev Mac's own console is "Bartels Dream Machine SE" at 192.168.10.1). API key works, one site "Default", 64 clients (22 wireless) in ~0.3 s.
- The Integration API names unnamed clients "<hostname> <last 4 of MAC>" (e.g. "Judsons-iPad-4 14:4c"); the suffix is stripped for name matching.
- API keys are now under Integrations in the Network app's left sidebar (UniFi OS 5+), not Settings > Control Plane.

- 0.1.2: summary presets colored by the `people_count` feedback (any / all / none / at least N; false while unknown so summaries go grey). Judson's 4 people: Pastor Judson, Pastor Kristina, Ethan Bartels, Delana Hoeve (MACs entered in Companion; matching not yet seen on site). Companion connection label is `unifi-presence`; variables readable at http://127.0.0.1:8000/api/variable/unifi-presence/<name>/value.

## Commands
```
npm install && npm run build && npm test
npm run package     # unifi-presence-0.1.2.tgz
```
