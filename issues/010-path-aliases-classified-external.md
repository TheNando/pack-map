---
id: 010
title: tsconfig path-alias imports are classified as external
status: open
priority: P2
type: feature
area: server
created: 2026-12-07
---

# 010: tsconfig path-alias imports are classified as external

## Summary

An import is "internal" only if its specifier starts with `.`. Projects that use
tsconfig `paths` (`@/components/Button`, `~/lib/x`) or workspace packages show
their own modules as **external packages**. They're listed alongside
`react`/`@mui/material` and missing from the internal view.

## Evidence

- `src/server/parse.ts:136`: `importedModule.source.startsWith(".") ? "internal" : "external"`.
- `src/server/files.ts` `resolveInternalImport` only handles relative paths.
- This repo's own `tsconfig.json` defines `"@/*": ["./src/*"]`, though the code doesn't use it.

## Impact

Wrong internal/external split and wrong counts for many real-world TS projects.
The External/Internal toggles in the UI become misleading.

## Proposed fix

1. Read `compilerOptions.baseUrl` and `paths` from the scanned root's `tsconfig.json` (and `jsconfig.json`).
   - `tsconfig.json` allows comments and trailing commas, so parse it with `Bun.JSONC.parse(await Bun.file(path).text())`. Verified on Bun 1.4.2: it handles comments and trailing commas.
   - Following `extends` is optional, but say so if it isn't supported.
2. In `mapImportsForModule`, before classifying, try to rewrite the specifier through the alias map (longest prefix wins, `*` substitution). If the rewritten path resolves in `cache.moduleResolutionMap`, treat the import as internal and key it by the resolved path.
3. Optionally handle a `baseUrl`-relative bare specifier the same way.
4. Consider making this a config option (`resolveAliases: boolean`, default true). That would need settings plumbing and a migration (002).

## Acceptance criteria

- [ ] `analyze.test.ts` fixture with a `tsconfig.json` that has `paths: { "@/*": ["src/*"] }`: `import { helper } from "@/lib/helper"` appears under `imports.internal["src/lib/helper.ts"]`, not external.
- [ ] Unresolvable alias specifiers fall back to external, as today.
- [ ] `docs/architecture.md` and the gotcha in `AGENTS.md` are updated.

## Related

- [007](007-import-parser-false-matches.md)
- [002](002-settings-db-has-no-migrations.md): needed if this becomes a setting.
