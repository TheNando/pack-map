---
id: 003
title: Module scan walks excluded directories like node_modules
status: open
priority: P1
type: perf
area: server
created: 2026-12-07
---

# 003: Module scan walks excluded directories like `node_modules`

## Summary

`buildModuleScanCache` globs the whole tree first and only then drops excluded
paths. With the default include `*.ts` → `**/*.ts`, every scan (startup, every
watch refresh, every config change) walks all of `node_modules`, which in
TypeScript projects is full of `.d.ts` files.

## Evidence

- `src/server/files.ts:125`: `new Bun.Glob(recursivePattern).scanSync(rootDir)`.
- `src/server/files.ts:131`: `.filter((filePath) => !isExcludedFile(filePath, exclude))` runs afterwards.
- `Bun.Glob`'s `ScanOptions` has no ignore or prune option (`vendor/llms/bun.llms-full.txt`, `interface ScanOptions`).
- Repro: a temp dir with `node_modules/deep/a/x.ts` and `src/y.ts` → `scanSync` returns both.

## Impact

Startup and refresh time grow with the size of `node_modules` rather than the
project. On large monorepos this can take seconds per scan and hold large
arrays of paths in memory. Watch mode makes it worse (see 016).

## Proposed fix

1. Replace the single global glob with a directory walker (`node:fs` `readdirSync(..., { withFileTypes: true })` or `opendir`). It should:
   - skip a directory as soon as `isExcludedFile(dirPath + "/", exclude)` matches;
   - test each file with `new Bun.Glob(pattern).match(relativePath)` for each include pattern.
2. Keep the current output exactly: sorted POSIX relative paths, deduplicated, hidden (dot) paths skipped as `scanSync` does by default.
3. Don't follow symlinks, matching the current default.

## Acceptance criteria

- [ ] New test: a fixture with a large or deep excluded directory isn't traversed. For example, spy on the walker, or put an unreadable directory under `node_modules` and check the scan still succeeds.
- [ ] Existing `files.test.ts` and `analyze.test.ts` pass unchanged.
- [ ] Scanning this repo (`bun run dev`) is measurably faster. Note the before/after time in the Resolution.

## Related

- [016](016-refresh-does-redundant-work.md): redundant scans during refresh.
