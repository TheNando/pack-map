# Recipes for common changes

Step-by-step checklists. Each lists every file that must change so nothing is
left half-wired. Run `bun test` at the end of each.

## Add a persisted UI-state field

Example: a `showCounts: boolean` toggle that survives reloads.

1. **`src/shared/settings.ts`** — add the field to `ProjectUiState` and a value to `DEFAULT_PROJECT_UI_STATE`.
2. **`src/server/settings.ts`**:
   - `ProjectSettingsRow`: add the column (`show_counts: number | null`).
   - `normalizeProjectUiState`: validate the incoming value, fall back to the default.
   - `createProjectUiStateFromRow`: map the column back (booleans are `0/1`).
   - `initializeSettingsDatabase`: add the column to `CREATE TABLE project_settings`.
   - **Migration**: existing databases already have the table, so `CREATE TABLE IF NOT EXISTS` won't add the column. Add an idempotent step after the `CREATE TABLE`s, e.g.:

     ```ts
     const columns = db.query(`PRAGMA table_info(project_settings)`).all() as { name: string }[];
     if (!columns.some((column) => column.name === "show_counts")) {
       db.exec(`ALTER TABLE project_settings ADD COLUMN show_counts INTEGER`);
     }
     ```

   - `getProjectSettingsRow`: add the column to the `SELECT`.
   - `saveProjectSettings`: add it to the `INSERT` column list, `VALUES`, `ON CONFLICT … SET`, and the `.run({...})` params.
3. **`src/server/settings.test.ts`** — extend the round-trip test's `uiState` and expected object.
4. **`src/client/lib/types.ts`** — nothing to do unless you added a new exported type (then re-export it).
5. **Client** — read with `const { uiState, updateUiState } = useAppSettings();` and write with `updateUiState({ showCounts: !uiState.showCounts })`. Saving and debouncing are automatic.

## Add a scan config option (like `include` / `exclude`)

Config changes trigger a re-scan, so only add things that affect analysis.

1. `src/shared/settings.ts` — add to `AppConfig` (optional), `ResolvedAppConfig` (required) and `DEFAULT_APP_CONFIG`.
2. `src/server/settings.ts` — `normalizeAppConfig`, `cloneConfig`, both tables (`*_json` column on `global_settings` and nullable on `project_settings`, plus a migration as above), `getAppSettings` merge logic, `saveGlobalSettings`, `saveProjectSettings` (only overwrite when the key is present in `update.config`), and the global seed in `initializeSettingsDatabase`.
3. Use it in `server/files.ts` / `server/analyze.ts`. If the UI should show it, surface it on `AnalyzeResult.fileStructure` in `src/shared/analyze.ts`.
4. Tests: `settings.test.ts` (defaults + override + fallback) and `analyze.test.ts` (effect on scan).
5. Update the Configuration section of `README.md`.

## Add an API route

1. If the payload is new, add request/response types to `src/shared/*.ts` and re-export them from `src/client/lib/types.ts`.
2. Put the logic in a `src/server/*.ts` module as an exported function with a test. Keep `src/index.ts` thin.
3. In `src/index.ts`, add an entry to `routes` **above** the `"/*": client` catch-all:

   ```ts
   "/api/thing": {
     async GET() {
       try {
         return Response.json(await getThing(executionDirectory));
       } catch (error) {
         console.error("❌ Failed to load thing", error);
         return new Response("Failed to load thing", { status: 500 });
       }
     },
   },
   ```

4. Client: add a `fetchThing()` helper that throws on `!response.ok`, and a `useQuery({ queryKey: ["thing"], queryFn: fetchThing, staleTime: Infinity, refetchOnWindowFocus: false })`. If several components need it, wrap it in a context module following the `lib/api.tsx` pattern.

## Add a WebSocket event

1. Server: in `src/index.ts`, send `JSON.stringify({ type: "your-event", ... })` to each client in `liveClients` (see `broadcastRefresh`).
2. Client: handle the new `payload.type` in the `message` listener in `src/client/lib/api.tsx`. Ignore unknown types and keep the `try/catch` around `JSON.parse`.
3. Document the message in `docs/architecture.md`.

## Add a CLI flag

1. `src/server/cli.ts` — add the field to `CliOptions` (with a default in `parseCliArgs`), a branch for the long and short form (support `--flag=value` if it takes a value), and a line in `getCliHelpText` (keep the column alignment).
2. `src/server/cli.test.ts` — update the `toEqual` objects in the existing tests (they compare whole options objects) and add a case for the new flag.
3. Consume `cliOptions.yourFlag` in `src/index.ts`.
4. Document it in `README.md` (Production → Flags).

## Change import parsing or resolution

- Parsing (`server/parse.ts`): add a case to `parse.test.ts` first (`extractImports` / `parseImportClause`). Remember both regexes are global; `lastIndex` is reset at the top of `extractImports`. Keep the sentinel member names (`default`, `*`, `(side-effect)`, `(dynamic)`) stable, since the UI and CSV export show them.
- Resolution (`server/files.ts`): extend `createModuleResolutionMap` / `resolveInternalImport`, and assert the resolved key in `analyze.test.ts` (`result.imports.internal["src/lib/helper.ts"]`).
- If the shape of `AnalyzeResult` changes, update `src/shared/analyze.ts`, `lib/export.ts` + its tests, and every consumer of `useAnalyzeResult()`.

## Add a client component

1. Create `src/client/components/MyThing.tsx` with a named export and an `interface MyThingProps`.
2. Compose shadcn primitives from `./ui/*` and icons from `lucide-react`; style with Tailwind tokens and `cn()`.
3. Get data from `useAnalyzeResult()` / `useAppSettings()`, not by fetching.
4. Extract any non-trivial filtering/sorting/tree-building into an exported pure function and test it in `MyThing.test.ts`.
5. Handle loading, error and empty states explicitly.

## Add a shadcn/ui primitive

Most common primitives already exist in `src/client/components/ui/` — check first.
If one is missing, there's no `components.json`, so the shadcn CLI isn't set up.
Copy the component source from the shadcn docs (see `vendor/llms/shadcn.llms.txt`
for links), save as `components/ui/<name>.tsx`, change the `cn` import to
`./utils`, and add any needed `@radix-ui/*` package with `bun add` (pin the exact
version like the others).

## Add an export format

1. Add a pure `build…Csv` (or other) function in `src/client/lib/export.ts`; reuse `escapeCsvValue` and the deterministic sort helpers.
2. Test the exact output string in `lib/export.test.ts`, including escaping.
3. Add a `DropdownMenuItem` under the Export submenu in `App.tsx`, with a `disabled` guard and a `handleExport…` function that calls `downloadCsvFile`.
