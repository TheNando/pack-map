# issues/

A lightweight, in-repo issue tracker: one Markdown file per ticket. Agents and
humans can read, pick up and close these without leaving the repo.

## Conventions

- **File name:** `NNN-kebab-case-title.md`. `NNN` is a zero-padded, never-reused id. Take the next free number.
- **Front matter:** `id`, `title`, `status`, `priority`, `type`, `area`, `created`. Copy [`_template.md`](_template.md).
- **Status:** `open` → `in-progress` → `done` (or `wontfix`). Closed tickets keep their file. Edit `status` and add a `## Resolution` section that names the commit or PR.
- **Priority:** `P1` fix soon (broken or risky) · `P2` should fix · `P3` nice to have.
- **Update this index** when you add a ticket or change its status or priority.
- When you fix an issue, also update any doc that mentions it (usually [`docs/tech-debt.md`](../docs/tech-debt.md) or the Gotchas section in [`AGENTS.md`](../AGENTS.md)).

## Index

| ID | Title | Priority | Type | Area | Status |
| --- | --- | --- | --- | --- | --- |
| [001](001-undeclared-bun-plugin-tailwind.md) | `bun-plugin-tailwind` isn't declared in package.json | P1 | bug | build | open |
| [002](002-settings-db-has-no-migrations.md) | Settings database has no schema migrations | P1 | bug | server | open |
| [003](003-scan-walks-excluded-directories.md) | Module scan walks excluded directories like `node_modules` | P1 | perf | server | open |
| [004](004-add-typecheck-script.md) | No typecheck: `typescript` not installed, no script | P2 | chore | tooling | open |
| [005](005-react-peer-dependency-mismatch.md) | React peer dependency says 18, React 19 is installed | P2 | chore | deps | open |
| [006](006-regex-filter-global-flag.md) | Regex filter with `g`/`y` flag matches inconsistently | P2 | bug | client | open |
| [007](007-import-parser-false-matches.md) | Import parser matches comments/strings, misses re-exports and `require` | P2 | bug | server | open |
| [008](008-websocket-never-reconnects.md) | Live-update WebSocket never reconnects | P2 | bug | client | open |
| [009](009-cli-errors-print-stack-trace.md) | Invalid CLI arguments print a stack trace | P2 | bug | server | open |
| [010](010-path-aliases-classified-external.md) | tsconfig path-alias imports are classified as external | P2 | feature | server | open |
| [011](011-module-tree-state-leaks.md) | Module tree state carries over between selected imports | P3 | bug | client | open |
| [012](012-remove-legacy-jotai-code.md) | Remove legacy Jotai code and `lib/utils.ts` | P3 | chore | client | open |
| [013](013-remove-unused-dependencies.md) | Remove unused dependencies | P3 | chore | deps | open |
| [014](014-remove-unused-assets-and-config.md) | Remove unused assets, styles and Vite/PostCSS config | P3 | chore | build | open |
| [015](015-editor-link-hardcoded.md) | "Open file" link is hard-coded to VS Code and POSIX paths | P3 | feature | client | open |
| [016](016-refresh-does-redundant-work.md) | Each refresh re-scans twice and reads files one at a time | P3 | perf | server | open |
| [017](017-settings-ui-and-config-refresh.md) | No settings UI, and config changes don't refresh the client | P3 | feature | client | open |
| [018](018-component-graph-placeholder.md) | Component Graph tab is a placeholder | P3 | feature | client | open |
| [019](019-formatting-not-enforced.md) | Prettier isn't installed and formatting isn't enforced | P3 | chore | tooling | open |
