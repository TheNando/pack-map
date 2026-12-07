# Code conventions

These are the patterns the existing code follows. Match them so new code reads
like the rest of the repo. When in doubt, copy the nearest existing example.

## Formatting

- Prettier defaults (`"prettier": {}` in package.json): 2-space indent, double
  quotes, semicolons, trailing commas, ~80-column wrap. Some older lines in
  `server/settings.ts` exceed 80 cols; don't reformat unrelated code.
- A blank line after guard clauses and between logical blocks:

  ```ts
  if (!query.data) {
    return;
  }

  if (hydratedProjectPathRef.current === query.data.projectPath) {
    return;
  }
  ```

- Always use braces for `if` bodies. (One-liners like `if (x) return false;` appear only inside short `.filter` callbacks.)

## TypeScript

- `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `moduleResolution: bundler`.
- Type-only imports use `import type` or inline `type`:
  `import { getAppConfig, type AppConfig } from "./utils";`
- Prefer `interface` for object shapes that are exported or are component props;
  `type` for unions, aliases and local row/record shapes
  (`type ProjectSettingsRow = {...}`, `type LiveConnectionStatus = "idle" | ...`).
- String-literal unions instead of enums (`"external" | "internal"`, `"asc" | "desc"`).
- Index access results are possibly `undefined`. Patterns used:
  - optional chaining: `data?.result.imports[sourceType][packageName]?.[importName] || []`
  - `const [, pattern, flags] = match; if (pattern === undefined) return null;`
  - non-null `!` right after an existence check or on regex groups that must exist (`namedImportMatch[1]!`).
- Narrow `unknown` with type guards (`isStringArray`, `isAddressInUse`) instead of casting.
- `as` casts are acceptable only at I/O boundaries: `await req.json() as UpdateAppSettingsRequest`, `.get() as ProjectSettingsRow | null`. Validate afterwards (normalize functions).
- `Awaited<ReturnType<typeof fn>>` is used rather than re-declaring a return type.

## Naming

- Files: server/lib modules are `camelCase.ts`; React components are `PascalCase.tsx`; shadcn primitives are `kebab-case.tsx` in `components/ui/`.
- Functions are verb-first and descriptive: `buildModuleScanCache`, `getWatchDirectories`, `createFilterMatcher`, `parseImportClause`, `normalizeAppConfig`, `formatUpdatedAt`.
  - `build*` constructs a derived structure, `create*` makes a new object/closure, `get*` reads/derives, `parse*` turns text into data, `normalize*` validates + fills defaults, `is*`/`has*` return booleans.
- Constants: `SCREAMING_SNAKE_CASE` (`DEFAULT_APP_CONFIG`, `SOURCE_TYPE_ORDER`, `STATIC_IMPORT_REGEX`).
- Sort comparators use `left`/`right` (server) or `a`/`b` (client); either is fine, be consistent within a function.
- Avoid abbreviations except well-known ones (`pkg`, `imp`, `db`, `ws`).
- SQL columns are `snake_case`; TS fields are `camelCase`; map between them explicitly.

## Functions and modules

- Prefer `function` declarations for top-level functions; arrow functions for short helpers assigned to `const` (`normalizePosixPath`) and callbacks.
- Export small pure functions so they can be tested directly. Inject environment-dependent values as parameters with defaults:

  ```ts
  export function getBrowserOpenCommand(url: string, platform: NodeJS.Platform = process.platform)
  export async function analyze(rootDir = process.cwd(), appConfig?: AppConfig, options?: {...})
  ```

- Factory + closure for stateful helpers instead of classes (`createAnalysisCoordinator(runAnalysis)` returns an object with a getter and methods). There are no classes in the codebase.
- Module-level mutable state is limited to `src/index.ts` (server lifecycle) and the cached DB handle in `server/settings.ts`.
- `void promise` marks intentionally un-awaited promises (`void refreshAnalysis(reason)`, `void queryClient.invalidateQueries(...)`).
- Barrels: `server/utils.ts` re-exports settings; `client/lib/types.ts` re-exports shared types. Add to the barrel rather than importing `shared/` deep from client code.

## Server (Bun)

- Bun-native APIs first: `Bun.serve`, `Bun.file(path).text()`, `new Bun.Glob(p).scanSync(dir)`, `Bun.spawn`, `bun:sqlite`.
- Node built-ins with the `node:` prefix: `node:path` (use `posix` for project-relative paths), `node:fs`, `node:os`.
- Routes are declared in the `routes` object of `Bun.serve` with per-method handlers. Each handler wraps its body in `try/catch`, logs with `console.error("❌ Failed to …", error)` and returns `new Response("Failed to …", { status: 500 })`. Successful JSON uses `Response.json(...)`.
- Validate request bodies minimally at the route, then rely on `normalize*` functions in the domain module.
- SQLite: `new Database(path, { create: true, strict: true })`, named parameters `$name` in SQL with plain keys in `.run({ name })`, upserts via `INSERT … ON CONFLICT(...) DO UPDATE SET col = excluded.col`. Arrays are stored as JSON text (`*_json`), booleans as `0/1`.
- Console output uses an emoji prefix per event type: 🚀 started, 🔎 scanning, 📦/🧭 results, 🔄 re-scan, ✅ success, 👀 watch, ⚠️ warning, ❌ error. Keep new log lines in that style.
- Paths: everything stored or returned is POSIX and relative to the root (`normalizePosixPath`). Only `absolutePath` on `ScannedModule` and `meta.rootDir` are absolute.
- Determinism: sort file lists with `localeCompare`; break count ties by name.

## Client (React)

### Components

- Named function exports (`export function PackageListView(...)`). Only `App.tsx` uses a default export.
- Props typed with an `interface XxxProps` directly above the component, destructured in the signature. Callback props are named `onXxx` and are optional when the parent may not care (`onSelectImport?`).
- Small private subcomponents live in the same file above the exported one (`VisibilityToggleButton`, `TreeNodeComponent`, `AnalyzeStatusBar`).
- Pure data logic used by a component is extracted to a top-level function in the same file (or `lib/`) and exported for tests (`getVisiblePackages`, `buildFileTree`).
- JSX sections get a short comment header: `{/* Filter panel */}`, `{/* Package List */}`.
- Conditional rendering: prefer `cond ? <X /> : null`. Render loading, error and empty states explicitly, in that order, before the list:

  ```tsx
  {isLoading ? <div …>Scanning modules...</div> : null}
  {error ? <div …>{error instanceof Error ? error.message : "Failed to load analysis."}</div> : null}
  {!isLoading && !error && items.length === 0 ? <div …>No imports found…</div> : null}
  ```

- List keys must be stable and unique across types: packages use `` `${pkg.type}:${pkg.name}` ``.
- Memoize derived lists with `useMemo` and list every dependency.

### State and data

- Server data: TanStack Query only. Query keys are single-word arrays (`["analyze"]`, `["settings"]`). Use `staleTime: Infinity`, `refetchOnWindowFocus: false`; refresh by invalidation.
- Fetch helpers are plain `async function fetchXxx()` in the `lib/*.tsx` module that owns the context. They throw `new Error(\`Failed to … : ${response.status}\`)` on `!response.ok`.
- Context modules follow one shape (see `lib/api.tsx`, `lib/settings.tsx`, `components/ThemeProvider.tsx`):

  ```tsx
  const XContext = createContext<XContextValue | null>(null);

  function useXState(): XContextValue { /* queries, effects */ return useMemo(() => ({ … }), [deps]); }

  export function XProvider({ children }: { children: ReactNode }) {
    const value = useXState();
    return <XContext.Provider value={value}>{children}</XContext.Provider>;
  }

  export function useX() {
    const context = useContext(XContext);
    if (!context) {
      throw new Error("useX must be used within XProvider");
    }
    return context;
  }
  ```

- Persisted UI preferences: `const { uiState, updateUiState } = useAppSettings();` then `updateUiState({ field: value })`. Never call the settings API directly from components.
- Effects that subscribe to something (WebSocket, timers, rAF) return a cleanup that removes every listener they added.
- Browser globals via `window.` for timers in client code (`window.setTimeout`) so the return type is `number`.

### Styling

- Tailwind v4 utility classes inline; merge conditional classes with `cn()` from `./ui/utils` (relative to `components/`).
- Use semantic tokens from `assets/styles/theme.css`, never raw hex: `bg-background`, `text-foreground`, `text-muted-foreground`, `bg-muted/30`, `bg-accent`, `bg-primary/10`, `text-primary`, `border`, `text-destructive`, `bg-chart-2`. Opacity modifiers (`/40`) are the way to get tints.
- Dark mode is the `.dark` class on `<html>` (`@custom-variant dark`); tokens switch automatically, so `dark:` variants are rarely needed in app code.
- Sizing idioms: `size-4` for icons in rows, `size-5` in headers; `text-xs`/`text-sm` for body; `rounded-lg border` for cards/rows; `px-3 py-2` row padding; `gap-2`/`gap-3`.
- Scrollable flex children need `min-h-0` (and `min-w-0` for truncation) on every flex ancestor — the layout relies on this (`flex min-h-0 flex-1 flex-col` → `overflow-y-auto`).
- Icons: `lucide-react` only, imported by name, sized with `className="size-4"`.
- Small pill badges: `rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide`.

### shadcn/ui (`components/ui/`)

- Vendored, generated code: don't edit for app-specific styling; pass `className` or compose in an app component. Bug fixes there are fine.
- Inside `ui/`, files import each other as `./utils`, `./button`, etc. `ui/sonner.tsx` was adapted to read the theme from `../ThemeProvider` (not `next-themes`). Keep that wiring if you regenerate it.
- Common usage: `<Button variant="ghost" size="icon">`, `<Input className="h-8">`, `Tabs*`, `DropdownMenu*`.

## Tests

- Framework: `bun:test` (`describe`, `test`, `expect`, `beforeEach`, `afterEach`). Use `test`, not `it`.
- Colocated as `name.test.ts` next to the module. Component logic tests import the exported pure function from the `.tsx` file (no DOM rendering setup exists).
- Test names are lowercase sentences describing behavior: `"parses short flags and equals syntax"`, `"returns true when either source map has references"`.
- Prefer `toEqual` on whole objects/arrays to pin down exact output (including order). CSV tests assert the full string built with `[...].join("\n")`.
- Filesystem tests: create fixtures under `mkdtemp(join(tmpdir(), "pack-map-"))`, build file contents with `[...lines].join("\n")`, track temp dirs and `rm(..., { recursive: true, force: true })` in `afterEach`.
- Settings/DB tests: point `PACK_MAP_CONFIG_DIR` at the temp dir, call `closeSettingsDatabase()` in both `beforeEach` and `afterEach`, and `delete process.env.…` afterwards.
- Async coordination: capture a resolver (`let resolveAnalysis!: (r: T) => void`) to control when a promise settles.
- Build typed fixtures with small factory helpers (`createAnalyzeResult(updatedAt)`); use `satisfies` when a partial literal must match an interface.

## Comments

- Sparse. Comment *why*, not what. Existing examples: `// Serve index.html for all unmatched routes.`, `// Ignore malformed messages.`
- Don't leave large commented-out blocks in new code (the one in `ComponentGraphView.tsx` is a deliberate placeholder).

## Git

- Commit subjects are short, imperative, sentence case, no prefix convention: "Regex filter support", "Fix package type filtering", "Persist app settings and fix detail panel scrolling".
