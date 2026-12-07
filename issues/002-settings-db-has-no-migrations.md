---
id: 002
title: Settings database has no schema migrations
status: open
priority: P1
type: bug
area: server
created: 2026-12-07
---

# 002: Settings database has no schema migrations

## Summary

`~/.config/pack-map/settings.db` is created with `CREATE TABLE IF NOT EXISTS`
and has no schema version. A release that adds a column won't add it to existing
users' databases. Their next `SELECT`/`INSERT` that names the new column will throw.

## Evidence

- `src/server/settings.ts:114-136`: `initializeSettingsDatabase` only creates tables. There is no `ALTER TABLE` and no `PRAGMA user_version`.
- Every new `ProjectUiState` field needs a new `project_settings` column (see `docs/recipes.md` → "Add a persisted UI-state field").

## Impact

After an upgrade, the app breaks for every existing user as soon as the schema
changes: `/api/settings` returns 500, and the analysis also fails because
`getAppConfig` reads the same table. The DB is shared by all projects on the
machine, so this affects every project.

## Proposed fix

1. Add schema versioning with `PRAGMA user_version`:
   - Read the version after opening.
   - Run an ordered list of migration functions (`migrations[i](db)`) inside a transaction.
   - Set `user_version` to the latest.
2. Treat the current schema as version 1. Its migration is the existing `CREATE TABLE IF NOT EXISTS` plus the global seed.
3. Optionally add a fallback that checks for columns with `PRAGMA table_info` (snippet in `docs/recipes.md`) for databases created before versioning.
4. Update the recipe in `docs/recipes.md` to say "add a migration".

## Acceptance criteria

- [ ] A test creates a DB with the old (v1) schema, opens it through `settings.ts` with a newer schema, and reads and writes successfully.
- [ ] Opening an up-to-date DB twice runs no migrations.
- [ ] `docs/recipes.md` and the gotcha in `AGENTS.md` describe the new process.

## Related

- [017](017-settings-ui-and-config-refresh.md): a settings UI will probably add new fields.
