---
id: 015
title: "\"Open file\" link is hard-coded to VS Code and POSIX paths"
status: open
priority: P3
type: feature
area: client
created: 2026-12-07
---

# 015: "Open file" link is hard-coded to VS Code and POSIX paths

## Summary

Module files in the detail panel link to
`` `vscode://file/${rootDir}/${node.path}` ``. Users of other editors (Cursor,
JetBrains, Zed, Sublime) get a dead link. On Windows, `rootDir` has backslashes
and a drive letter, so the URL is malformed.

## Evidence

- `src/client/components/ModuleListView.tsx:66`.
- `meta.rootDir` is an absolute OS path (`src/index.ts` passes `process.cwd()`). On POSIX the URL becomes `vscode://file//Users/...` (double slash), which VS Code happens to accept.

## Impact

The click-to-open feature only works for VS Code on macOS and Linux.

## Proposed fix

1. Add an `editor` UI-state field (`"vscode" | "cursor" | "idea" | "zed" | "none"`). This needs settings plumbing plus a migration (002) and a picker. It fits naturally in the settings UI (017).
2. Add a pure `buildEditorUrl(editor, rootDir, relativePath)` in `src/client/lib/`:
   - normalize backslashes to `/`;
   - make sure there's exactly one `/` between scheme and path;
   - URL-encode path segments.
3. Test it for each editor, and for Windows (`C:\\repo`) and POSIX roots.
4. Optionally, a server route `POST /api/open` that spawns the user's `$EDITOR`, avoiding URL schemes altogether.

## Acceptance criteria

- [ ] `buildEditorUrl` has unit tests covering POSIX and Windows roots and paths with spaces.
- [ ] The editor choice persists per project, and `none` renders plain text instead of a link.

## Related

- [002](002-settings-db-has-no-migrations.md), [017](017-settings-ui-and-config-refresh.md)
