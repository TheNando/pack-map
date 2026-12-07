---
id: 016
title: Each refresh re-scans twice and reads files one at a time
status: open
priority: P3
type: perf
area: server
created: 2026-12-07
---

# 016: Each refresh re-scans twice and reads files one at a time

## Summary

In watch mode, each refresh:
- runs `analyze()`, which globs the tree and reads and parses **every** module, awaiting each file read one after another;
- then calls `rebuildWatchers()`, which loads settings and globs the whole tree **again** just to get the folder list.

Nothing is cached between refreshes, even though a typical change touches a
single file.

## Evidence

- `src/server/analyze.ts:57-60`: `for (const module of cache.modules) { const content = await Bun.file(module.absolutePath).text(); … }`
- `src/index.ts:106-118`: `rebuildWatchers` calls `getModuleScanCache(executionDirectory)` again after every refresh.

## Impact

Refresh latency grows linearly with project size, multiplied by the scan cost
in 003. This is noticeable on large repos when saving files rapidly.

## Proposed fix

1. Have `analyze()` return its `ModuleScanCache` (or the watch directory list) along with the result, and pass that to `rebuildWatchers` instead of re-scanning. `analyze` is the only producer, so this could be an internal return type or a second exported function.
2. Read files concurrently with a small limit (e.g. `Promise.all` over batches of 64) to avoid hitting file-descriptor limits.
3. Optional, bigger: cache parsed imports per file keyed by `mtimeMs` + size, and re-parse only changed files. The import map is then rebuilt from cached per-file results, which is cheap.
4. Optional: only rebuild watchers when the folder set actually changed.

## Acceptance criteria

- [ ] One glob per refresh, not two.
- [ ] File reads overlap. The test suite still passes, and the `analyze` output is identical (paths sorted, deterministic).
- [ ] If caching is added, a test shows an unchanged file isn't re-read.

## Related

- [003](003-scan-walks-excluded-directories.md)
