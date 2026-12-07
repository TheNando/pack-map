---
id: 014
title: Remove unused assets, styles and Vite/PostCSS config
status: open
priority: P3
type: chore
area: build
created: 2026-12-07
---

# 014: Remove unused assets, styles and Vite/PostCSS config

## Summary

Several files from the design-tool export and the pre-redesign UI are never
imported. The Vite config is the most misleading: it suggests Vite builds the
client, but Bun does.

## Evidence

- `src/client/assets/FileIcon.tsx`, `FolderIcon.tsx`, `LoadingIcon.tsx`, `PackageIcon.tsx`, `react.svg`, `package-search.png`: no imports. The app uses `lucide-react`.
- `src/client/assets/styles/default_shadcn_theme.css`: not imported (`index.css` imports `fonts.css`, `tailwind.css`, `theme.css`).
- `src/client/assets/styles/fonts.css`, `globals.css`: empty files. `fonts.css` is imported by `index.css`.
- `src/client/vite.config.ts`: not used by any script. Its `@` alias resolves to the non-existent `src/client/src`.
- `src/client/postcss.config.mjs`: comment-only, not used by Bun.
- `.gitignore` ignores `config.json`, left over from the old file-based config. Settings now live in SQLite.

## Impact

Noise for agents and contributors. The Vite config invites someone to "fix" the
build in the wrong tool.

## Proposed fix

1. Delete the unused icon components, `react.svg`, `package-search.png` (check the README doesn't reference it), `default_shadcn_theme.css`, `globals.css`, `vite.config.ts` and `postcss.config.mjs`.
2. Either delete `fonts.css` and its `@import` in `index.css`, or keep it as the place for future `@font-face` rules. Pick one and note it.
3. Remove the `config.json` line from `.gitignore`.
4. Remove the Vite devDependencies and `pnpm.overrides` (coordinate with 013).
5. Update `docs/tech-debt.md` and the Vite gotcha in `AGENTS.md`.

## Acceptance criteria

- [ ] The listed files are gone. `bun run dev` renders the same UI in light and dark themes.
- [ ] `bun run build:cli` succeeds, and `bun test` passes.

## Related

- [013](013-remove-unused-dependencies.md)
