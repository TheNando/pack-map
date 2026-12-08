import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import {
  DEFAULT_APP_CONFIG,
  DEFAULT_PROJECT_UI_STATE,
  type AppConfig,
  type AppSettingsResponse,
  type ProjectUiState,
  type ResolvedAppConfig,
  type UpdateAppSettingsRequest,
} from "../shared/settings";

type GlobalSettingsRow = {
  include_json: string;
  exclude_json: string;
};

type ProjectSettingsRow = {
  project_path: string;
  include_json: string | null;
  exclude_json: string | null;
  theme: string | null;
  sort_by: string | null;
  sort_order: string | null;
  filter_text: string | null;
  show_filter_panel: number | null;
  show_internal: number | null;
  show_external: number | null;
  module_view_mode: string | null;
};

let settingsDatabase: Database | undefined;
let settingsDatabasePath: string | undefined;

function cloneConfig(config: ResolvedAppConfig): ResolvedAppConfig {
  return {
    include: [...config.include],
    exclude: [...config.exclude],
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

function parseStringArray(value: string | null | undefined) {
  if (!value) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    return isStringArray(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function normalizeAppConfig(
  config?: AppConfig,
  fallback: ResolvedAppConfig = DEFAULT_APP_CONFIG,
): ResolvedAppConfig {
  return {
    include: isStringArray(config?.include) ? [...config.include] : [...fallback.include],
    exclude: isStringArray(config?.exclude) ? [...config.exclude] : [...fallback.exclude],
  };
}

function normalizeProjectUiState(uiState?: Partial<ProjectUiState>): ProjectUiState {
  return {
    theme: uiState?.theme === "light" ? "light" : DEFAULT_PROJECT_UI_STATE.theme,
    sortBy: uiState?.sortBy === "count" ? "count" : DEFAULT_PROJECT_UI_STATE.sortBy,
    sortOrder:
      uiState?.sortOrder === "desc" ? "desc" : DEFAULT_PROJECT_UI_STATE.sortOrder,
    filter: typeof uiState?.filter === "string" ? uiState.filter : DEFAULT_PROJECT_UI_STATE.filter,
    showFilterPanel:
      typeof uiState?.showFilterPanel === "boolean"
        ? uiState.showFilterPanel
        : DEFAULT_PROJECT_UI_STATE.showFilterPanel,
    showInternal:
      typeof uiState?.showInternal === "boolean"
        ? uiState.showInternal
        : DEFAULT_PROJECT_UI_STATE.showInternal,
    showExternal:
      typeof uiState?.showExternal === "boolean"
        ? uiState.showExternal
        : DEFAULT_PROJECT_UI_STATE.showExternal,
    moduleViewMode:
      uiState?.moduleViewMode === "list"
        ? "list"
        : DEFAULT_PROJECT_UI_STATE.moduleViewMode,
  };
}

function createProjectUiStateFromRow(row?: ProjectSettingsRow): ProjectUiState {
  return {
    theme: row?.theme === "light" ? "light" : DEFAULT_PROJECT_UI_STATE.theme,
    sortBy: row?.sort_by === "count" ? "count" : DEFAULT_PROJECT_UI_STATE.sortBy,
    sortOrder:
      row?.sort_order === "desc" ? "desc" : DEFAULT_PROJECT_UI_STATE.sortOrder,
    filter: typeof row?.filter_text === "string" ? row.filter_text : DEFAULT_PROJECT_UI_STATE.filter,
    showFilterPanel:
      typeof row?.show_filter_panel === "number"
        ? row.show_filter_panel === 1
        : DEFAULT_PROJECT_UI_STATE.showFilterPanel,
    showInternal:
      typeof row?.show_internal === "number"
        ? row.show_internal === 1
        : DEFAULT_PROJECT_UI_STATE.showInternal,
    showExternal:
      typeof row?.show_external === "number"
        ? row.show_external === 1
        : DEFAULT_PROJECT_UI_STATE.showExternal,
    moduleViewMode:
      row?.module_view_mode === "list"
        ? "list"
        : DEFAULT_PROJECT_UI_STATE.moduleViewMode,
  };
}

function addColumnIfMissing(
  db: Database,
  table: string,
  column: string,
  type: string,
) {
  const columns = db.query(`PRAGMA table_info(${table})`).all() as {
    name: string;
  }[];

  if (!columns.some((existing) => existing.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  }
}

function initializeSettingsDatabase(db: Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS global_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      include_json TEXT NOT NULL,
      exclude_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS project_settings (
      project_path TEXT PRIMARY KEY,
      include_json TEXT,
      exclude_json TEXT,
      theme TEXT,
      sort_by TEXT,
      sort_order TEXT,
      filter_text TEXT,
      show_filter_panel INTEGER,
      show_internal INTEGER,
      show_external INTEGER,
      module_view_mode TEXT,
      updated_at TEXT NOT NULL
    );
  `);

  // Migrations: CREATE TABLE IF NOT EXISTS never adds columns to an existing
  // table, so every column added after the first release needs a line here.
  addColumnIfMissing(db, "project_settings", "module_view_mode", "TEXT");

  const existingGlobalSettings = db
    .query(`SELECT include_json, exclude_json FROM global_settings WHERE id = 1`)
    .get() as GlobalSettingsRow | null;

  if (existingGlobalSettings) {
    return;
  }

  db.query(`
      INSERT INTO global_settings (id, include_json, exclude_json, updated_at)
      VALUES (1, $include_json, $exclude_json, $updated_at)
    `)
    .run({
      include_json: JSON.stringify(DEFAULT_APP_CONFIG.include),
      exclude_json: JSON.stringify(DEFAULT_APP_CONFIG.exclude),
      updated_at: new Date().toISOString(),
    });
}

function getDatabase() {
  const dbPath = getSettingsDatabasePath();

  if (settingsDatabase && settingsDatabasePath === dbPath) {
    return settingsDatabase;
  }

  closeSettingsDatabase();
  mkdirSync(dirname(dbPath), { recursive: true });

  settingsDatabase = new Database(dbPath, {
    create: true,
    strict: true,
  });
  settingsDatabasePath = dbPath;
  initializeSettingsDatabase(settingsDatabase);

  return settingsDatabase;
}

function getGlobalSettingsRow(db = getDatabase()) {
  return db
    .query(`SELECT include_json, exclude_json FROM global_settings WHERE id = 1`)
    .get() as GlobalSettingsRow | null;
}

function getProjectSettingsRow(projectPath: string, db = getDatabase()) {
  return db
    .query(`
      SELECT
        project_path,
        include_json,
        exclude_json,
        theme,
        sort_by,
        sort_order,
        filter_text,
        show_filter_panel,
        show_internal,
        show_external,
        module_view_mode
      FROM project_settings
      WHERE project_path = $project_path
    `)
    .get({ project_path: resolve(projectPath) }) as ProjectSettingsRow | null;
}

function getGlobalSettings(db = getDatabase()): ResolvedAppConfig {
  const row = getGlobalSettingsRow(db);
  return normalizeAppConfig({
    include: parseStringArray(row?.include_json),
    exclude: parseStringArray(row?.exclude_json),
  });
}

export function getSettingsDirectory() {
  const override = process.env.PACK_MAP_CONFIG_DIR;
  return resolve(override || join(homedir(), ".config", "pack-map"));
}

export function getSettingsDatabasePath() {
  const override = process.env.PACK_MAP_SETTINGS_DB_PATH;
  return resolve(override || join(getSettingsDirectory(), "settings.db"));
}

export function closeSettingsDatabase() {
  settingsDatabase?.close();
  settingsDatabase = undefined;
  settingsDatabasePath = undefined;
}

export async function getAppSettings(
  projectPath = process.cwd(),
): Promise<AppSettingsResponse> {
  const resolvedProjectPath = resolve(projectPath);
  const db = getDatabase();
  const globalSettings = getGlobalSettings(db);
  const projectSettings = getProjectSettingsRow(resolvedProjectPath, db) ?? undefined;

  const includeOverride = parseStringArray(projectSettings?.include_json);
  const excludeOverride = parseStringArray(projectSettings?.exclude_json);

  return {
    projectPath: resolvedProjectPath,
    config: {
      include: includeOverride ?? [...globalSettings.include],
      exclude: excludeOverride ?? [...globalSettings.exclude],
    },
    uiState: createProjectUiStateFromRow(projectSettings),
  };
}

export async function getAppConfig(projectPath = process.cwd()) {
  const settings = await getAppSettings(projectPath);
  return cloneConfig(settings.config);
}

export async function saveGlobalSettings(config: AppConfig) {
  const db = getDatabase();
  const nextConfig = normalizeAppConfig(config);

  db.query(`
      INSERT INTO global_settings (id, include_json, exclude_json, updated_at)
      VALUES (1, $include_json, $exclude_json, $updated_at)
      ON CONFLICT(id) DO UPDATE SET
        include_json = excluded.include_json,
        exclude_json = excluded.exclude_json,
        updated_at = excluded.updated_at
    `)
    .run({
      include_json: JSON.stringify(nextConfig.include),
      exclude_json: JSON.stringify(nextConfig.exclude),
      updated_at: new Date().toISOString(),
    });

  return cloneConfig(nextConfig);
}

export async function saveProjectSettings(
  projectPath: string,
  update: UpdateAppSettingsRequest,
) {
  const resolvedProjectPath = resolve(projectPath);
  const db = getDatabase();
  const currentRow = getProjectSettingsRow(resolvedProjectPath, db) ?? undefined;
  const currentUiState = createProjectUiStateFromRow(currentRow);

  const nextUiState = normalizeProjectUiState({
    ...currentUiState,
    ...update.uiState,
  });

  const includeJson =
    update.config && "include" in update.config
      ? JSON.stringify(normalizeAppConfig(update.config).include)
      : currentRow?.include_json ?? null;
  const excludeJson =
    update.config && "exclude" in update.config
      ? JSON.stringify(normalizeAppConfig(update.config).exclude)
      : currentRow?.exclude_json ?? null;

  db.query(`
      INSERT INTO project_settings (
        project_path,
        include_json,
        exclude_json,
        theme,
        sort_by,
        sort_order,
        filter_text,
        show_filter_panel,
        show_internal,
        show_external,
        module_view_mode,
        updated_at
      )
      VALUES (
        $project_path,
        $include_json,
        $exclude_json,
        $theme,
        $sort_by,
        $sort_order,
        $filter_text,
        $show_filter_panel,
        $show_internal,
        $show_external,
        $module_view_mode,
        $updated_at
      )
      ON CONFLICT(project_path) DO UPDATE SET
        include_json = excluded.include_json,
        exclude_json = excluded.exclude_json,
        theme = excluded.theme,
        sort_by = excluded.sort_by,
        sort_order = excluded.sort_order,
        filter_text = excluded.filter_text,
        show_filter_panel = excluded.show_filter_panel,
        show_internal = excluded.show_internal,
        show_external = excluded.show_external,
        module_view_mode = excluded.module_view_mode,
        updated_at = excluded.updated_at
    `)
    .run({
      project_path: resolvedProjectPath,
      include_json: includeJson,
      exclude_json: excludeJson,
      theme: nextUiState.theme,
      sort_by: nextUiState.sortBy,
      sort_order: nextUiState.sortOrder,
      filter_text: nextUiState.filter,
      show_filter_panel: nextUiState.showFilterPanel ? 1 : 0,
      show_internal: nextUiState.showInternal ? 1 : 0,
      show_external: nextUiState.showExternal ? 1 : 0,
      module_view_mode: nextUiState.moduleViewMode,
      updated_at: new Date().toISOString(),
    });

  return getAppSettings(resolvedProjectPath);
}