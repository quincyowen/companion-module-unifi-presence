# companion-module-unifi-presence

Bitfocus Companion module that shows whether key staff are on site, based on their phones being connected to a UniFi network (built for a UniFi Dream Machine Pro SE). See [companion/HELP.md](companion/HELP.md) for setup.

## Layout

- `src/unifi.ts`: reads connected clients from the UniFi OS console. API key mode uses the Integration API (`/proxy/network/integration/v1/sites/{id}/clients`, paged); login mode uses `/api/auth/login` and `/proxy/network/api/s/{site}/stat/sta`. Self-signed certificate accepted.
- `src/presence.ts`: matches people to devices (MAC or client name) and applies the off-site delay.
- `src/`: config, feedbacks (incl. RGBA frame overlay), presets, variables, actions.
- `test/module.test.mjs`: runs the compiled module against a mock HTTPS UniFi console with a fake Companion base.

## Develop

```
npm install
npm run build
npm test            # needs Node 22+ and openssl
npm run package     # produces unifi-presence-0.1.2.tgz
```
