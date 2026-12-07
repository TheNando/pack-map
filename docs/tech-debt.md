# Tech debt and leftovers

The client was redesigned in commit `dc0719f` ("Overhaul UI…"), starting from
a design-tool export. Several files and dependencies from before that, or from
the export, are still around. **Don't build on them.** Delete them only when
asked, or when it's part of the change you're making.

Each item here has a ticket in [`issues/`](../issues/README.md) with fix steps
and acceptance criteria. When a ticket is closed, remove or update its line here.

## Dead or legacy code

| Item | Status | Notes |
| --- | --- | --- |
| `src/client/lib/utils.ts` + `utils.test.ts` | Legacy, unused by the app | Old Jotai atoms and a pre-redesign `AnalyzeResult` shape (`atom<AnalyzeResult>({})` wouldn't typecheck against the current type). Its `buildImportMapCsv` duplicates the one in `lib/export.ts`. Use `lib/export.ts` and `components/ui/utils.ts` (`cn`) instead. |
| `jotai` `<Provider>` in `client.tsx` | Unused | No atoms are used at runtime. Don't add Jotai state; use TanStack Query or React context. |
| `src/client/assets/{File,Folder,Loading,Package}Icon.tsx`, `react.svg`, `package-search.png` | Unused | Use `lucide-react` icons. |
| `src/client/assets/styles/default_shadcn_theme.css` | Unused | Real tokens are in `theme.css`. `fonts.css` and `globals.css` are empty. |
| `src/client/components/ComponentGraphView.tsx` | Placeholder | Renders "In development". The mock graph data and commented `ReactFlow` code are kept on purpose. |
| `src/client/vite.config.ts`, `postcss.config.mjs` | Unused | Bun bundles the client. The Vite `@` alias points to a non-existent `src/client/src`. |
| `saveGlobalSettings` (server) | No caller | No route exposes global settings yet. |
| "Settings" menu item in `App.tsx` | Disabled | No settings UI yet. `useAppSettings().updateConfig` exists for when one is built. |

## Dependencies

- **Used by app code:** `react`, `react-dom`, `@tanstack/react-query`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`, `@radix-ui/react-{slot,tabs,dropdown-menu}` and whatever the vendored `components/ui/*` import, plus `tailwindcss` and `tw-animate-css`.
- **Installed but unused by app code:** `@mui/material`, `@mui/icons-material`, `@emotion/*`, `@popperjs/core`, `react-popper`, `react-dnd*`, `react-slick`, `react-responsive-masonry`, `canvas-confetti`, `motion`, `react-router`, `next-themes`, `reactflow` (only the placeholder), `jotai`. (`@mui/material` appears in tests only as a fixture string.)
- **Undeclared:** `bun-plugin-tailwind` is required by `bunfig.toml`, `build.ts` and `build-cli.ts` but isn't in `package.json` or `bun.lock`. A fresh `bun install` may not install it. The fix is `bun add -d bun-plugin-tailwind`.
- **Vite toolchain** (`vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, and the `pnpm.overrides` block) isn't used by any script.
- **React versions:** `peerDependencies` pins `react`/`react-dom` 18.3.1, but React 19 is installed and `@types/react` is `^19`. Code should work on both. Avoid React-19-only APIs unless the peer range is updated.
- **No `typescript`** package, so there's no typecheck script.

## Known limitations

- Import extraction is regex-based. It can match `import` text inside comments or strings, and it ignores `export … from "x"` re-exports and `require()`.
- tsconfig path aliases (`@/foo`) are classified as **external** imports, because only specifiers starting with `.` count as internal.
- No DB schema versioning or migrations (see [recipes.md](recipes.md#add-a-persisted-ui-state-field)).
- Each refresh re-reads and re-parses every module. There's no per-file caching.
- In `ModuleListView`, tree nodes use the array index as the React key.
