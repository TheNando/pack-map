---
id: 017
title: No settings UI, and config changes don't refresh the client
status: open
priority: P3
type: feature
area: client
created: 2026-12-07
---

# 017: No settings UI, and config changes don't refresh the client

## Summary

The menu has a disabled "Settings" item, and `include`/`exclude` can only be
changed by editing SQLite by hand. The plumbing exists
(`useAppSettings().updateConfig`, `PUT /api/settings`, `saveGlobalSettings`).
But there's a latent bug that will appear as soon as a UI calls it: **in
snapshot mode (no `--watch`) the client never learns that the re-scan
happened.**

## Evidence

- `src/client/App.tsx:220-223`: `<DropdownMenuItem disabled>` Settings.
- `src/client/lib/settings.tsx:128-131`: `updateConfig` updates the `["settings"]` cache but doesn't invalidate `["analyze"]`.
- `src/index.ts` PUT handler: re-scans and then `broadcastRefresh()` over WebSocket. But the client only opens the socket when `watchEnabled` (`lib/api.tsx`), so snapshot-mode clients get nothing.
- `src/index.ts:120`: if a refresh is already running, `refreshAnalysis` returns immediately (queued), so the PUT can respond **before** the new analysis exists.
- `saveGlobalSettings` (`src/server/settings.ts`) has no route.

## Impact

No way to configure scanning without touching the DB. When a UI is added,
changes will look like they did nothing until the page is reloaded.

## Proposed fix

1. Server: make `refreshAnalysis` return a promise that resolves when *this* change's analysis is done, including when it was queued. The PUT handler can then await it.
2. Client: after `updateConfig` resolves, `invalidateQueries({ queryKey: ["analyze"] })`.
3. Build a Settings dialog (`components/ui/dialog.tsx`):
   - textareas or tag inputs for `include` and `exclude`;
   - "Save for this project" vs "Save as global default" (new `PUT /api/settings/global` → `saveGlobalSettings`);
   - "Reset project to global" (set the project's columns to null);
   - show the project path from `useAppSettings().projectPath`.
4. Enable the menu item.

## Acceptance criteria

- [ ] Without `--watch`, changing `include` in the dialog updates the package list without a reload.
- [ ] With `--watch`, the same works, and only one re-scan happens.
- [ ] Server tests cover the global-settings route and the "PUT waits for re-scan" behavior, ideally by extracting the refresh queue into a testable module like `analysisCoordinator.ts`.

## Related

- [002](002-settings-db-has-no-migrations.md), [015](015-editor-link-hardcoded.md)
