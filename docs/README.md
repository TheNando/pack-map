# docs/

Project documentation, shared by human contributors and AI agents.

- [architecture.md](architecture.md): runtime flow, API and WebSocket contract, data model, settings store, client state.
- [conventions.md](conventions.md): code style and patterns for server, client, styling and tests.
- [recipes.md](recipes.md): checklists for common changes.
- [tech-debt.md](tech-debt.md): leftovers, unused dependencies, known limitations.

Entry points: [`README.md`](../README.md) for users, [`AGENTS.md`](../AGENTS.md)
for agents (`CLAUDE.md` imports it).

Known problems and planned work are tracked as tickets in
[`issues/`](../issues/README.md).

Third-party reference material (Bun and shadcn/ui llms.txt snapshots) lives in
[`vendor/llms/`](../vendor/llms/README.md), not here.

## Naming

- Lowercase kebab-case topic names (`tech-debt.md`), not audience names (no `llm-*.md`).
- Uppercase names only for the standard root files (`README`, `AGENTS`, `CLAUDE`, `CONTRIBUTING`, `CHANGELOG`, `LICENSE`).
- Use numbered names only where order matters, e.g. future decision records in `docs/decisions/0001-short-title.md`.
