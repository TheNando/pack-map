---
id: 006
title: Regex filter with g/y flag matches inconsistently
status: open
priority: P2
type: bug
area: client
created: 2026-12-07
---

# 006: Regex filter with `g`/`y` flag matches inconsistently

## Summary

The package list filter accepts `/pattern/flags`. If the user includes `g` or
`y`, `RegExp.prototype.test` becomes stateful (`lastIndex`), so the same regex
alternates between matching and not matching identical values. Packages and
imports then disappear seemingly at random.

## Evidence

- `src/client/components/PackageListView.tsx:28-46` (`parseRegexFilter`) passes the user's flags straight to `new RegExp`.
- `PackageListView.tsx:58`: `(value) => regex.test(value)` reuses the one instance for every value.
- Repro: `const r = /react/g; ["react","react","react"].map(v => r.test(v))` → `[true, false, true]`.

Related nit in the same function: sorting imports by count (`:91`, `a.count - b.count`) has no name tie-break, unlike the package sort just below it. The order of equal counts depends on the server's input order.

## Impact

Wrong filter results, and "Export → Current view" exports the wrong rows.

## Proposed fix

1. In `parseRegexFilter`, strip `g` and `y` from the flags (`flags.replace(/[gy]/g, "")`), or reset `regex.lastIndex = 0` before each `test`. Stripping is simpler and has no runtime cost.
2. Add `|| a.name.localeCompare(b.name)` as a tie-break for the import count sort.

## Acceptance criteria

- [ ] New `PackageListView.test.ts` case: filter `/mui/g` over several packages returns the same result as `/mui/`.
- [ ] New case: imports with equal counts are ordered by name under `sortBy: "count"`.

## Related

- `docs/conventions.md` → "Determinism".
