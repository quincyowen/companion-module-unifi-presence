# Companion Module: unifi-presence

Bitfocus Companion module that shows whether key staff are on site, based on their phones being connected to the UniFi network (Dream Machine Pro SE). API key and password are Companion `secret-text` fields; never hardcode them.

**Read CLAUDE.md first.** It has verified facts and decisions for this module.

## Stack
- TypeScript, `@companion-module/base` ~1.14, Node 22.

## Build / test
- `npm install`, `npm run build`, `npm test` (Node 22), `npm run package` to make the .tgz.

## Rules
- Never put passwords, VPN keys, or NAS logins in code or commits.
- Ask before `git push` or deleting files. Keep changes small and run the tests after each change.
