---
id: 007
title: Import parser matches comments/strings, misses re-exports and require
status: open
priority: P2
type: bug
area: server
created: 2026-12-07
---

# 007: Import parser matches comments/strings, misses re-exports and `require`

## Summary

`extractImports` is regex-based. It reports imports that exist only in comments
or string literals, and it ignores dependency edges that aren't `import`
statements: `export … from "x"` and `require("x")`.

## Evidence

- `src/server/parse.ts:11-13`: `STATIC_IMPORT_REGEX` and `DYNAMIC_IMPORT_REGEX`.
- Repro with `extractImports` on:

  ```ts
  // import x from "commented";
  const s = 'import y from "in-string"';
  export { a } from "reexport";
  const z = require("cjs");
  ```

  → returns `commented` and `in-string`, and doesn't return `reexport` or `cjs`.

## Impact

Inaccurate counts: phantom packages from commented-out code or docs strings,
and missing usage for barrel files (`index.ts` re-exports are common) and CJS
or JS projects scanned with a custom `include`.

## Proposed fix

Option A: use Bun's lexer. `new Bun.Transpiler({ loader: "tsx" }).scanImports(code)`
skips comments and strings and reports re-exports (as `import-statement`),
`require-call` and `dynamic-import`. Verified with Bun 1.4.2. Two caveats:
- It **drops `import type` and imports that are never used** (TypeScript import
  elision). Today those are recorded on purpose: `analyze.test.ts` expects
  `react → ReactNode` from an `import type`. So it can't replace the regex outright.
- It returns paths only, no member names.

  A workable hybrid is to blank out comments and string literals first (keeping
  offsets), then run the existing regexes plus new ones for `export … from` and
  `require`.

Option B, simpler and recommended to start: strip comments before matching, and
add regexes for `export … from` (members as the re-exported names, `*` for
`export *`) and `require("x")` (member `(require)`). String literals that
contain `import … from "…"` are rare in real code, so accept that limitation
and document it.

Either way:
1. Add `(require)` and `(re-export)` or similar to the documented sentinel member names (`docs/architecture.md`, `AGENTS.md`).
2. Keep `import type` handling (types are still recorded today, which is intended).

## Acceptance criteria

- [ ] `parse.test.ts` covers comments, strings, `export { a } from`, `export * from`, `require()`, and multi-line import clauses.
- [ ] `analyze.test.ts` still passes, or expectations are updated deliberately.
- [ ] Docs list any new sentinel names.

## Related

- [010](010-path-aliases-classified-external.md): resolution side of the same pipeline.
