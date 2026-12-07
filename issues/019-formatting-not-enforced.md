---
id: 019
title: Prettier isn't installed and formatting isn't enforced
status: open
priority: P3
type: chore
area: tooling
created: 2026-12-07
---

# 019: Prettier isn't installed and formatting isn't enforced

## Summary

`package.json` has `"prettier": {}` (defaults), but Prettier isn't a dependency
and there's no `format` script. Formatting has already drifted: several lines
in `src/server/settings.ts` exceed 80 columns, and `lib/api.tsx` ends with a
stray-indented `}`.

## Evidence

- No `prettier` in `devDependencies` or `node_modules/.bin`.
- `awk 'length > 80' src/server/settings.ts` lists multiple lines.
- `src/client/lib/api.tsx`, last lines: ` }` with a leading space.

## Impact

Agents and editors format differently, causing noisy diffs.

## Proposed fix

1. `bun add -d prettier` (exact version).
2. Add the scripts `"format": "prettier --write ."` and `"format:check": "prettier --check ."`.
3. Add `.prettierignore` covering `dist`, `vendor`, `bun.lock` and `node_modules`.
4. Run `bun run format` once in a **separate, formatting-only commit** so blame stays readable. Optionally list that commit in `.git-blame-ignore-revs`.
5. Mention `bun run format` in the Commands section of `AGENTS.md`.

## Acceptance criteria

- [ ] `bun run format:check` passes on a clean tree.
- [ ] `AGENTS.md` documents the command.

## Related

- [004](004-add-typecheck-script.md)
