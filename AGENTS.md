# AGENTS.md — Pack Map

Guide for AI coding agents (and humans) working in this repo. Read this first;
follow the links for depth.

| Doc | Read it when |
| --- | --- |
| [docs/architecture.md](docs/architecture.md) | You need to understand data flow, the API/WebSocket contract, or the shape of `AnalyzeResult` |
| [docs/conventions.md](docs/conventions.md) | You are writing or reviewing any code (style, patterns, naming, testing) |
| [docs/recipes.md](docs/recipes.md) | You are making a common kind of change (new setting, route, CLI flag, UI component…) |
| [docs/tech-debt.md](docs/tech-debt.md) | You see dead code, unused deps or odd config and wonder whether to use or delete it |
| [issues/README.md](issues/README.md) | You're looking for work, or fixing a known bug (one ticket per file, with fix steps and acceptance criteria) |
| [vendor/llms/README.md](vendor/llms/README.md) | You need Bun or shadcn/ui API reference (large third-party snapshots: search, don't read whole) |

## What this project is

Pack Map is a **single-process Bun app**: a CLI that scans the directory it is
launched from, indexes every `import` in matching source files, and serves a
React UI for browsing "which packages/members are imported, and by which
files". It also compiles to a standalone binary (`dist/pack-map`).

- Runtime / bundler / test runner / package manager: **Bun** (never npm, node, vite, jest).
- Server: `Bun.serve` with route objects + an HTML import for the client (Bun fullstack dev server).
- Client: React + TanStack Query + Tailwind CSS v4 + shadcn/ui (Radix) + lucide-react.
- Persistence: `bun:sqlite` at `~/.config/pack-map/settings.db` (global defaults + per-project overrides and UI state).

## Commands

```bash
bun install            # install deps
bun run dev            # hot-reloading dev server (bun --hot src/index.ts), scans the repo itself
bun run start -- --port 4000 --open --watch   # production-mode run
bun test               # run all tests (bun:test, colocated *.test.ts)
bun test src/server/parse.test.ts             # run one file
bun run build:cli      # compile standalone binary to dist/pack-map
bun run build          # static browser bundle of src/**/*.html into dist/ (rarely needed)
```

There is **no typecheck or lint script** and `typescript` is not installed.
If you need a typecheck, ask before adding `typescript` as a devDependency.
Always run `bun test` after changes; all tests should pass.

Tests that touch settings must never write to the real
`~/.config/pack-map` — set `PACK_MAP_CONFIG_DIR` (or
`PACK_MAP_SETTINGS_DB_PATH`) to a temp dir and call `closeSettingsDatabase()`
in `afterEach` (see `src/server/settings.test.ts`).

## Layout

```
src/
  index.ts                 # entry: CLI parsing, Bun.serve routes, WebSocket, fs watchers, refresh queue
  shared/                  # types + defaults shared by server and client (the API contract)
    analyze.ts             #   AnalyzeResult, PackageImportSummary, ModuleReference…
    settings.ts            #   AppConfig, ProjectUiState, DEFAULT_APP_CONFIG, DEFAULT_PROJECT_UI_STATE
  server/                  # pure-ish Node/Bun modules, each with a colocated *.test.ts
    analyze.ts             #   orchestrates scan → parse → package summaries
    files.ts               #   glob scan, exclude matching, module resolution map, watch dirs
    parse.ts               #   regex import extraction + import-clause parsing
    settings.ts            #   SQLite settings store (global + per-project)
    analysisCoordinator.ts #   shares one in-flight analysis between startup and first request
    cli.ts                 #   argv parsing, help text, browser-open command
    utils.ts               #   re-export barrel for settings (+ AppConfig type)
  client/
    index.html, client.tsx # HTML entry (imported by src/index.ts) and React root
    App.tsx                # layout shell, menu, status bar, export actions
    lib/
      api.tsx              #   AnalyzeProvider / useAnalyzeResult (query + live WebSocket)
      settings.tsx         #   SettingsProvider / useAppSettings (persisted UI state, debounced save)
      types.ts             #   client barrel re-exporting src/shared types — import types from here
      export.ts            #   CSV builders + download helper
    components/            # app components (PascalCase.tsx) + ThemeProvider
      ui/                  #   vendored shadcn/ui primitives — treat as library code
    assets/styles/         # index.css → tailwind.css + theme.css (design tokens, light/dark)
docs/                      # project docs for humans and agents (architecture, conventions, recipes, tech debt)
issues/                    # in-repo issue tracker: NNN-title.md tickets + index (see issues/README.md)
vendor/llms/               # third-party llms.txt snapshots (Bun, shadcn) — search only, don't edit
```

## Rules of thumb (the short list)

1. **Use Bun APIs.** `Bun.file`, `Bun.Glob`, `Bun.spawn`, `bun:sqlite`, `bun:test`. Use `node:`-prefixed imports for Node built-ins (`node:path`, `node:fs`).
2. **Shared contract lives in `src/shared/`.** Any type crossing the HTTP/WebSocket boundary goes there. Server imports `../shared/x`; client imports via `src/client/lib/types.ts` (add re-exports there).
3. **Relative imports only.** The `@/*` alias in tsconfig exists but is unused; don't introduce it.
4. **`import type` for type-only imports** (`verbatimModuleSyntax` is on). Mixed: `import { foo, type Bar } from "..."`.
5. **Strict TS with `noUncheckedIndexedAccess`.** Indexing returns `T | undefined`: guard, use `?.`, or `!` only where the invariant is local and obvious.
6. **Extract logic into pure exported functions and test them** (e.g. `getVisiblePackages` is exported from `PackageListView.tsx` purely for tests; `getBrowserOpenCommand(url, platform)` takes the platform as a parameter).
7. **UI state that should survive reloads goes through `useAppSettings().updateUiState`**, which persists per project to SQLite. Ephemeral state (expanded rows, local filter inputs) stays in `useState`.
8. **Style with Tailwind utilities + semantic tokens** (`bg-background`, `text-muted-foreground`, `bg-primary/10`, `border`) and `cn()` from `components/ui/utils`. No hard-coded colors, no CSS files per component.
9. **Reuse `components/ui/*`** before writing a new primitive. Don't restyle them in place; pass `className`.
10. **Deterministic output.** Sort with `localeCompare` and always break ties by name. Paths are POSIX and relative to the scanned root.
11. **Don't use** `jotai`, MUI/Emotion, `reactflow`, or the other unused dependencies for new code — see [docs/tech-debt.md](docs/tech-debt.md).
12. **Keep formatting Prettier-default**: 2 spaces, double quotes, semicolons, trailing commas, ~80 cols.

## Gotchas

Known bugs and planned fixes are tracked in [issues/](issues/README.md). If you fix one, set its `status: done`, add a `## Resolution`, update the index, and remove the matching gotcha below.


- **New DB columns need a migration line.** `settings.ts` uses `CREATE TABLE IF NOT EXISTS`, which never adds columns to existing users' databases. Add the column to the `CREATE TABLE` *and* an `addColumnIfMissing(...)` call in `initializeSettingsDatabase`. See the recipe in [docs/recipes.md](docs/recipes.md#add-a-persisted-ui-state-field).
- **Changing `config` (include/exclude) via `PUT /api/settings` triggers a full re-scan**; changing only `uiState` does not.
- **Internal imports are keyed by resolved file path** (e.g. `src/lib/helper.ts`), external by specifier (e.g. `@mui/material`). Only specifiers starting with `.` are internal — tsconfig path aliases are treated as external.
- **Import parsing is regex-based** (`parse.ts`), not an AST. It will also match `import` text inside strings/comments. Keep changes covered by `parse.test.ts`.
- **Special member names**: `default`, `*` (namespace), `(side-effect)` (bare `import "x"`), `(dynamic)` (`import("x")`). The UI and CSV export display these verbatim.
- `bun-plugin-tailwind` is used by `bunfig.toml`, `build.ts`, `build-cli.ts` but is **not declared in package.json** (it's present in node_modules only).
- `vite.config.ts` / `postcss.config.mjs` under `src/client/` are leftovers from a design-tool export; Bun does the bundling. Don't wire up Vite.
- The "Component Graph" tab is intentionally a placeholder (`ComponentGraphView.tsx` holds commented-out mock code).
