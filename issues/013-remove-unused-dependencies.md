---
id: 013
title: Remove unused dependencies
status: open
priority: P3
type: chore
area: deps
created: 2026-12-07
---

# 013: Remove unused dependencies

## Summary

`package.json` carries many packages from the design-tool export and earlier
iterations that no source file imports. They slow installs, enlarge the
lockfile, and mislead agents into thinking MUI, Jotai or React Router are part
of the stack.

## Evidence

`grep -rl 'from "<pkg>' src` finds no app usage for:

- UI libraries: `@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled`
- Positioning, drag-and-drop and layout: `@popperjs/core`, `react-popper`, `react-dnd`, `react-dnd-html5-backend`, `react-slick`, `react-responsive-masonry`
- Misc: `canvas-confetti`, `motion`, `react-router`, `next-themes` (`ui/sonner.tsx` uses `../ThemeProvider`), `jotai` (see 012)
- `reactflow`: only the placeholder graph (018). Keep it if 018 is planned soon.
- Vite toolchain: `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, and the `pnpm.overrides` block (see 014).

`@mui/material` appears in tests only as a fixture **string**, so removing the package doesn't affect them.

Packages imported only by unused `components/ui/*` files (e.g. `recharts` via `ui/chart.tsx`, `embla-carousel-react` via `ui/carousel.tsx`) are a separate question. See "Proposed fix", step 3.

## Impact

Slower installs. The lockfile churns on audits. Bun only bundles what's
imported, so binary size probably isn't affected, but agents get confused about
the stack.

## Proposed fix

1. Re-verify each package with `grep -rn '"<pkg>' src build.ts build-cli.ts` (include subpath imports).
2. `bun remove <pkgs…>` in one commit. Run `bun test`, `bun run dev` and `bun run build:cli`.
3. Decide separately whether to prune unused `components/ui/*` primitives and their packages, or keep the full shadcn kit for future use. Record the decision in `docs/tech-debt.md`.
4. Update the dependency section of `docs/tech-debt.md` and rule 11 in `AGENTS.md`.

## Acceptance criteria

- [ ] None of the packages listed under Evidence remain unless the Resolution says why.
- [ ] Clean `bun install`, `bun test`, `bun run dev` and `bun run build:cli` all succeed.

## Related

- [001](001-undeclared-bun-plugin-tailwind.md), [005](005-react-peer-dependency-mismatch.md), [012](012-remove-legacy-jotai-code.md), [014](014-remove-unused-assets-and-config.md), [018](018-component-graph-placeholder.md)
