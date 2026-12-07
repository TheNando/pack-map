---
id: 012
title: Remove legacy Jotai code and lib/utils.ts
status: open
priority: P3
type: chore
area: client
created: 2026-12-07
---

# 012: Remove legacy Jotai code and `lib/utils.ts`

## Summary

`src/client/lib/utils.ts` is left over from before the UI redesign. It has
Jotai atoms typed against an old `AnalyzeResult` shape and a duplicate CSV
builder. Nothing in the app imports it. Only its test does. `client.tsx` still
wraps the app in a Jotai `<Provider>` that nothing uses.

## Evidence

- `src/client/lib/utils.ts:11`: `export const importMapAtom = atom<AnalyzeResult>({});` (invalid for the current type).
- `grep -rn "lib/utils" src` → no app imports (`components/ui/utils.ts` is a different file that holds `cn`).
- `src/client/lib/utils.test.ts` tests the legacy `buildImportMapCsv`, `formatFolderLabel` and `formatPackageLabel`.
- `src/client/client.tsx:2,12-16`: `import { Provider } from "jotai"` wrapping the tree.

## Impact

Agents find two `buildImportMapCsv` functions and two `utils.ts` files and may
build on the wrong one. It also blocks a clean typecheck (004).

## Proposed fix

1. Delete `src/client/lib/utils.ts` and `src/client/lib/utils.test.ts`.
2. Remove the Jotai `Provider` from `client.tsx`.
3. Remove `FilteredMemberEntry` and `FilteredPackageEntry` from `lib/types.ts` if nothing else uses them.
4. Remove `jotai` from `package.json` (or leave that to 013).
5. Update `docs/tech-debt.md` and rule 11 in `AGENTS.md`.

## Acceptance criteria

- [ ] `grep -rn "jotai" src` returns nothing.
- [ ] `bun test` passes (two fewer test cases), and the UI works in `bun run dev`.

## Related

- [004](004-add-typecheck-script.md), [013](013-remove-unused-dependencies.md)
