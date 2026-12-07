---
id: 008
title: Live-update WebSocket never reconnects
status: open
priority: P2
type: bug
area: client
created: 2026-12-07
---

# 008: Live-update WebSocket never reconnects

## Summary

In `--watch` mode the client opens one WebSocket to `/api/analyze/events`. If
it closes (server restart, laptop sleep, network blip), the status changes to
"Live updates disconnected" and stays there. The page silently stops updating
until the user reloads.

## Evidence

- `src/client/lib/api.tsx:56-90`: the socket is created once per `watchEnabled` change. `handleClose` only calls `setLiveConnectionStatus("disconnected")`, and nothing retries.
- The server restarts often in development: `bun --hot` and re-running the CLI.

## Impact

Watch mode is the headline feature, and it quietly stops working. The data shown
can be stale while the status bar is the only clue.

## Proposed fix

1. In the effect, wrap socket creation in `connect()`. On `close`/`error`, schedule `connect()` again with capped exponential backoff (e.g. 0.5 s → 1 s → 2 s … max 10 s), and reset the backoff on `open`.
2. On a successful **re**connect, invalidate `["analyze"]`, since refreshes may have been missed.
3. The cleanup must clear the pending timer and close the current socket, so unmounting or `watchEnabled` → false stops retries.
4. Optionally show "Reconnecting…" (`connecting` status) while retrying.

## Acceptance criteria

- [ ] Run with `--watch`, stop and restart the server on the same port: the status returns to "connected" without a reload, and edits after the restart show up.
- [ ] No timers or sockets leak after unmount (check that the effect cleanup clears both).

## Related

- `docs/architecture.md` → "HTTP / WebSocket contract".
