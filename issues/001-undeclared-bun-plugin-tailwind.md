---
id: 001
title: bun-plugin-tailwind isn't declared in package.json
status: open
priority: P1
type: bug
area: build
created: 2026-12-07
---

# 001: `bun-plugin-tailwind` isn't declared in package.json

## Summary

The Tailwind plugin that Bun uses to compile the client CSS is used in three
places but isn't listed in `package.json` or `bun.lock`. It only works because
it happens to be in the local `node_modules`.

## Evidence

- `bunfig.toml:3`: `plugins = ["bun-plugin-tailwind"]` (dev and start server)
- `build.ts:2` and `build-cli.ts:3`: `import plugin from "bun-plugin-tailwind"`
- `grep -c bun-plugin-tailwind bun.lock` → `0`

## Impact

A fresh clone plus `bun install` (CI, a new contributor, an agent in a clean
sandbox) may fail to start the dev server or build the CLI, or may serve the UI
without Tailwind styles.

## Proposed fix

1. `bun add -d bun-plugin-tailwind`, pinning the exact version like the other deps.
2. Commit the updated `package.json` and `bun.lock`.
3. Remove the "Undeclared" bullet in `docs/tech-debt.md` and the matching gotcha in `AGENTS.md`.

## Acceptance criteria

- [ ] `bun-plugin-tailwind` appears in `devDependencies` and `bun.lock`.
- [ ] From a clean checkout (`rm -rf node_modules && bun install`), `bun run dev` serves a styled UI and `bun run build:cli` succeeds.

## Related

- [013](013-remove-unused-dependencies.md): touches `package.json` too, so do them together or in sequence.
