@AGENTS.md

## Claude Code notes

- The repo guide above (AGENTS.md) is the source of truth; update it, not this file, when conventions change.
- `vendor/llms/` holds third-party doc snapshots (Bun ~2 MB, shadcn index). Grep them for the API you need; never read them whole. See `vendor/llms/README.md`.
- To see the app, run `bun run dev` in the background and open the printed URL (defaults to port 3000, falls back up to 3009 if taken). It scans whatever directory it is started from.
