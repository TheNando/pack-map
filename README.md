# Pack Map

Pack Map is a Bun-powered CLI web app that scans the folder it is launched from, caches the discovered module/file structure, indexes imports, and serves a browser UI for exploring the results.

## What it does

When Pack Map starts, it:

1. loads global defaults and per-project overrides from `~/.config/pack-map/settings.db`,
2. scans the current working directory for matching modules,
3. caches the file/folder structure using relative paths,
4. indexes external imports and internal relative imports separately,
5. serves the client UI and analysis API from a single Bun process.

## Configuration

Pack Map stores settings in a centralized SQLite database at
`~/.config/pack-map/settings.db`. Global defaults are seeded automatically, and
project-specific overrides are keyed by the absolute folder path of the scanned
directory.

The main scan settings are:

- `include`: glob patterns for module files to scan
- `exclude`: path fragments to skip while scanning

The default seeded values are:

- `include`: `*.ts`, `*.tsx`
- `exclude`: `/node_modules/`, `/dist/`

## Development

Install dependencies:

```bash
bun install
```

Run the dev server:

```bash
bun run dev
```

Run the tests:

```bash
bun test
```

Contributor and AI-agent guidance (architecture, conventions, recipes) lives in
[AGENTS.md](AGENTS.md) and [docs/](docs/README.md).

## Production

Run the app with runtime bundling:

```bash
bun run start
```

Flags:

```bash
bun run start -- --port 4000 --open --watch
```

- `--port`: choose the server port
- `--open`: open the app in your default browser after startup
- `--watch`: re-scan the project as files change and push updates live to the browser

## Standalone CLI build

Build a standalone executable with Bun:

```bash
bun run build:cli
```

Then run the generated binary from the project directory you want to analyze:

```bash
./dist/pack-map --open --watch
```

## Tech stack

- [Bun](https://bun.com)
- [React](https://react.dev)
- [TanStack Query](https://tanstack.com/query)
- [Tailwind CSS](https://tailwindcss.com)
