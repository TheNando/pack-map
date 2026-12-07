---
id: 004
title: "No typecheck: typescript not installed, no script"
status: open
priority: P2
type: chore
area: tooling
created: 2026-12-07
---

# 004: No typecheck. `typescript` isn't installed and there's no script

## Summary

`tsconfig.json` turns on strict checks (`strict`, `noUncheckedIndexedAccess`,
`verbatimModuleSyntax`), but nothing ever runs them. Bun strips types without
checking, so type errors only show up in an editor, if at all.

## Evidence

- No `typescript` in `package.json` or `node_modules`. No `typecheck` script.
- Code that likely fails today:
  - `src/client/lib/utils.ts:11`: `atom<AnalyzeResult>({})`. `{}` isn't a valid `AnalyzeResult` (legacy shape, see 012).
  - `src/client/components/ui/sonner.tsx:3`: `ToasterProps` is a type imported without `type`, which `verbatimModuleSyntax` rejects (TS1484).

## Impact

Agents and contributors can't check their changes beyond `bun test`. Type drift
between `src/shared` and its consumers goes unnoticed.

## Proposed fix

1. `bun add -d typescript` (exact version).
2. Add `"typecheck": "tsc --noEmit"` to `package.json` scripts.
3. Run it and fix the errors. Expect some in `components/ui/*` (generated code) and `lib/utils.ts` (delete it via 012 rather than fixing it).
4. Add `bun run typecheck` to the Commands section of `AGENTS.md` and remove the "no typecheck" notes from `AGENTS.md` and `docs/tech-debt.md`.

## Acceptance criteria

- [ ] `bun run typecheck` exits 0.
- [ ] `AGENTS.md` tells agents to run it alongside `bun test`.

## Related

- [012](012-remove-legacy-jotai-code.md): removes one known source of errors.
- [019](019-formatting-not-enforced.md): similar tooling gap.
