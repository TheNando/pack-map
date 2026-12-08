# Architecture

Pack Map is one Bun process that both analyzes the launch directory and serves
the UI. There is no separate frontend dev server.

```
            ┌──────────────────────── src/index.ts ────────────────────────┐
 argv ────► │ parseCliArgs ─► startServer (Bun.serve, port fallback 3000–09)│
            │                                                               │
            │ analysis = createAnalysisCoordinator(() => analyze(cwd))      │
            │   analyze ─► getModuleScanCache (files.ts)                    │
            │           ─► Bun.file(...).text() ─► mapImportsForModule      │
            │           ─► buildPackageSummaries                            │
            │                                                               │
            │ --watch: fs.watch every module folder ─► queueRefresh (200ms) │
            │          ─► refreshAnalysis ─► broadcast "analysis-refresh"   │
            └───────────────────────────────────────────────────────────────┘
                     ▲ HTTP /api/*          ▲ WS /api/analyze/events
                     │                      │
            ┌────────┴──────────── src/client ──────────────────────────────┐
            │ SettingsProvider (["settings"] query + debounced PUT)         │
            │  └ ThemeProvider (toggles .dark on <html>)                    │
            │     └ AnalyzeProvider (["analyze"] query + WebSocket)         │
            │        └ AppContent: PackageListView │ ImportDetailPanel      │
            └───────────────────────────────────────────────────────────────┘
```

## Startup sequence (`src/index.ts`)

1. Parse argv (`server/cli.ts`). `--help` prints and exits. Unknown args throw.
2. Start the HTTP server **before** analysis so the browser can load immediately
   (commit "Start client before analysis"). If no port was requested and `PORT`
   is unset, it retries the next port on `EADDRINUSE`, up to 10 tries.
3. Optionally open the browser (`getBrowserOpenCommand`).
4. `analysis.start()` runs the first scan. Any `GET /api/analyze` that arrives
   meanwhile awaits the same promise (that's what `analysisCoordinator.ts` is for).
5. With `--watch`, attach `fs.watch` to the root and every folder containing a
   module (`getWatchDirectories`). Watchers are rebuilt after each refresh since
   the folder set may change.

Refreshes are debounced (200 ms) and serialized: if a refresh is running, the
next one is queued (`isRefreshing` / `refreshQueued`).

## HTTP / WebSocket contract

| Route | Method | Response | Notes |
| --- | --- | --- | --- |
| `/api/analyze` | GET | `AnalyzeResponse` = `{ result: AnalyzeResult }` | Cached; never re-scans on request |
| `/api/settings` | GET | `AppSettingsResponse` | Resolved config + UI state for `process.cwd()` |
| `/api/settings` | PUT | `AppSettingsResponse` | Body: `UpdateAppSettingsRequest`. Re-scans if `config` changed |
| `/api/analyze/events` | WS upgrade | server-pushed JSON | Handled in `fetch`, not `routes` |
| `/*` | GET | `client/index.html` | Bun bundles the HTML import (HMR in dev) |

Errors are plain-text `Response`s with 400/500 and a `console.error("❌ …", error)`.

WebSocket messages (server → client only):

```ts
{ type: "connected", updatedAt: string, watchEnabled: boolean }  // on open
{ type: "analysis-refresh", rootDir: string, updatedAt: string } // after each refresh
```

The client opens the socket only when `result.meta.watchEnabled` is true, and
on `analysis-refresh` it invalidates the `["analyze"]` query (refetching the
whole result; there are no incremental diffs).

## Data model (`src/shared/analyze.ts`)

```ts
AnalyzeResult {
  meta: { rootDir, updatedAt /* ISO */, watchEnabled }
  fileStructure: { include: string[], moduleCount, folderCount }
  imports: {
    external: { [specifier]: { [member]: ModuleReference[] } }
    internal: { [resolvedPath]: { [member]: ModuleReference[] } }
  }
  packages: PackageImportSummary[]   // flattened, pre-sorted view of `imports`
}

ModuleReference { path: "src/lib/a.ts", folder: "src/lib", fileName: "a.ts" }
PackageImportSummary {
  name, type: "external" | "internal",
  totalCount,    // number of distinct members imported from the package
  totalModules,  // number of distinct files importing anything from it
  imports: { name, count /* files importing that member */ }[]
}
```

Invariants:

- `path`/`folder` are POSIX, relative to `rootDir`, no leading `./` or `/`. Root-level files have `folder: ""`.
- A file appears at most once per (package, member) — `addModuleReference` dedupes by path.
- `packages` is sorted external-first, then by name; each `imports` list by count desc, then name.
- Member names: real identifiers, plus `default`, `*`, `(side-effect)`, `(dynamic)`. Aliases (`a as b`) record the original name `a`; `type` modifiers are stripped.

## Scanning and resolution (`server/files.ts`)

- `include` patterns without a `/` or `**` are made recursive (`*.ts` → `**/*.ts`) and run through `Bun.Glob#scanSync(rootDir)`.
- `exclude` entries are **substring** matches, not globs. A pattern ending in `/` matches a whole path segment (`/dist/` won't match `distance.ts`).
- Defaults: include `*.ts`, `*.tsx`; exclude `/node_modules/`, `/dist/` (`DEFAULT_APP_CONFIG`).
- `moduleResolutionMap` maps `path`, extensionless path, and for `index.*` files also the folder and `folder/index` to the module. `resolveInternalImport` joins the specifier against the importer's folder and looks it up; if not found (e.g. a `.css` file or a file outside `include`), the normalized path is used as-is.

## Settings store (`server/settings.ts`)

- DB path: `$PACK_MAP_SETTINGS_DB_PATH` or `$PACK_MAP_CONFIG_DIR/settings.db` or `~/.config/pack-map/settings.db`.
- One cached `Database` handle, re-opened if the resolved path changes (lets tests swap env vars). `closeSettingsDatabase()` resets it.
- Tables:
  - `global_settings` — single row (`id = 1`), `include_json`, `exclude_json`. Seeded from `DEFAULT_APP_CONFIG` on first open.
  - `project_settings` — keyed by absolute `project_path`; nullable `include_json`/`exclude_json` (null = inherit global) and one column per `ProjectUiState` field (booleans as 0/1 integers, `filter` stored as `filter_text`).
- Migrations: after the `CREATE TABLE IF NOT EXISTS` statements, `initializeSettingsDatabase` calls `addColumnIfMissing` for each column added after the original schema (currently `module_view_mode`). Each call checks `PRAGMA table_info` and only runs `ALTER TABLE … ADD COLUMN` when needed, so it is safe on every startup.
- Read path: `getProjectSettingsRow` → `createProjectUiStateFromRow` (row → state, validating each enum/type and falling back to `DEFAULT_PROJECT_UI_STATE`).
- Write path: `saveProjectSettings` merges the patch over current state, runs `normalizeProjectUiState`, and upserts the whole row. Only keys *present* in `update.config` overwrite config columns.
- `saveGlobalSettings` exists but no route calls it.

## Client state

| State | Where | Persistence |
| --- | --- | --- |
| Analysis result | TanStack Query `["analyze"]` via `AnalyzeProvider` | Server memory; refetched on WS refresh |
| Settings + UI state | `["settings"]` query + local `uiState` in `SettingsProvider` | SQLite; PUT debounced 250 ms after change |
| Theme | `uiState.theme` through `ThemeProvider` | SQLite (part of UI state) |
| Module view (tree/list) | `uiState.moduleViewMode`, read in `ImportDetailPanel` | SQLite (part of UI state) |
| Selected import, visible packages | `useState` in `AppContent` | none |
| Expanded packages, module filter | `useState` in components | none |

Both queries use `staleTime: Infinity` and `refetchOnWindowFocus: false`:
data only changes when the server says so.

`SettingsProvider` hydrates local `uiState` from the server once per
`projectPath`, then treats local state as the source of truth and pushes
changes back (`lastPersistedUiStateRef` avoids echo saves).

## UI composition

- `App.tsx` — two-column layout: left (max-w-md) header + `PackageListView` + hover-expanding `AnalyzeStatusBar`; right `ImportDetailPanel` or an empty-state.
- `PackageListView` — filter panel (sort by name/count, asc/desc, text or `/regex/flags` filter, external/internal toggles), collapsible package rows, member buttons. Reports the visible list upward for "Export → Current view".
- `ImportDetailPanel` — tabs: `ModuleListView` (importing modules as a file tree or a sorted list of full paths, switched by a persisted Tree/List toggle; an export button saves the filtered paths as `.txt`; files link to `vscode://file/<root>/<path>`) and the placeholder `ComponentGraphView`.
- Export (`lib/export.ts`): "All loaded data" (`buildImportMapCsv`, one row per source/package/member/file) and "Current view" (`buildPackageViewCsv`).

## Builds

- `bun run dev` / `start`: Bun bundles `client/index.html` on the fly; `bunfig.toml` registers `bun-plugin-tailwind` for `serve.static`.
- `bun run build:cli` (`build-cli.ts`): `Bun.build({ compile })` of `src/index.ts` → single executable embedding the client.
- `bun run build` (`build.ts`): generic Bun template script that bundles all `src/**/*.html` for the browser into `dist/`. Not needed for normal use.
