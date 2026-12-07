---
id: 005
title: React peer dependency says 18, React 19 is installed
status: open
priority: P2
type: chore
area: deps
created: 2026-12-07
---

# 005: React peer dependency says 18, React 19 is installed

## Summary

`package.json` lists `react` and `react-dom` 18.3.1 as optional
**peerDependencies** and doesn't list them as dependencies. The installed
version is React 19 and `@types/react` is `^19`. It's unclear which version the
app is meant to run on, and nothing pins it.

## Evidence

- `package.json`: `"peerDependencies": { "react": "18.3.1", "react-dom": "18.3.1" }` with `peerDependenciesMeta.optional: true`.
- `node_modules/react/package.json` → `"version": "19.2.4"`.
- `devDependencies`: `"@types/react": "^19"`, `"@types/react-dom": "^19"`.

## Impact

The React version depends on whatever Bun resolves to satisfy transitive peers,
and could change on reinstall. The standalone binary bundles whatever is
installed. The types (19) may allow APIs the declared runtime (18) lacks.

## Proposed fix

1. Decide on React 19 (what actually runs today).
2. Move `react` and `react-dom` into `dependencies` with exact versions matching the lockfile. Remove the `peerDependencies` and `peerDependenciesMeta` blocks, which only make sense for a library.
3. Pin `@types/react` and `@types/react-dom` to matching majors.
4. Update the React note in `docs/tech-debt.md`.

## Acceptance criteria

- [ ] `package.json` declares `react` and `react-dom` as regular dependencies at the installed version.
- [ ] `bun install` from clean gives the same React version. The app runs and `bun test` passes.

## Related

- [013](013-remove-unused-dependencies.md)
