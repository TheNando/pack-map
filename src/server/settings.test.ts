import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  closeSettingsDatabase,
  getAppConfig,
  getAppSettings,
  getSettingsDatabasePath,
  saveProjectSettings,
} from "./settings";

let tempDirectory = "";

beforeEach(async () => {
  tempDirectory = await mkdtemp(join(tmpdir(), "pack-map-settings-"));
  process.env.PACK_MAP_CONFIG_DIR = join(tempDirectory, "config");
  delete process.env.PACK_MAP_SETTINGS_DB_PATH;
  closeSettingsDatabase();
});

afterEach(async () => {
  closeSettingsDatabase();
  delete process.env.PACK_MAP_CONFIG_DIR;
  delete process.env.PACK_MAP_SETTINGS_DB_PATH;
  await rm(tempDirectory, { recursive: true, force: true });
});

describe("settings database", () => {
  test("creates the database and seeds global defaults on first load", async () => {
    const config = await getAppConfig("/tmp/example-project");

    expect(config).toEqual({
      include: ["*.ts", "*.tsx"],
      exclude: ["/node_modules/", "/dist/"],
    });
    expect(await Bun.file(getSettingsDatabasePath()).exists()).toBe(true);
  });

  test("returns project overrides for the requested absolute path", async () => {
    const projectPath = "/tmp/overridden-project";

    await saveProjectSettings(projectPath, {
      config: {
        include: ["*.js"],
        exclude: ["/coverage/"],
      },
      uiState: {
        theme: "light",
        sortBy: "count",
        sortOrder: "desc",
        filter: "react",
        showFilterPanel: true,
        showInternal: true,
        showExternal: false,
        moduleViewMode: "list",
      },
    });

    expect(await getAppConfig(projectPath)).toEqual({
      include: ["*.js"],
      exclude: ["/coverage/"],
    });

    expect(await getAppSettings(projectPath)).toEqual({
      projectPath,
      config: {
        include: ["*.js"],
        exclude: ["/coverage/"],
      },
      uiState: {
        theme: "light",
        sortBy: "count",
        sortOrder: "desc",
        filter: "react",
        showFilterPanel: true,
        showInternal: true,
        showExternal: false,
        moduleViewMode: "list",
      },
    });
  });

  test("falls back to the seeded global settings for other projects", async () => {
    await saveProjectSettings("/tmp/project-a", {
      config: { exclude: ["/build/"] },
    });

    expect(await getAppConfig("/tmp/project-b")).toEqual({
      include: ["*.ts", "*.tsx"],
      exclude: ["/node_modules/", "/dist/"],
    });
  });

  test("defaults the module view to tree", async () => {
    const settings = await getAppSettings("/tmp/new-project");

    expect(settings.uiState.moduleViewMode).toBe("tree");
  });

  test("falls back to tree for an unknown module view", async () => {
    const projectPath = "/tmp/invalid-view-project";

    await saveProjectSettings(projectPath, {
      uiState: { moduleViewMode: "grid" as never },
    });

    expect((await getAppSettings(projectPath)).uiState.moduleViewMode).toBe(
      "tree",
    );
  });

  test("adds the module view column to a database created before it existed", async () => {
    const projectPath = "/tmp/legacy-project";
    const dbPath = getSettingsDatabasePath();
    mkdirSync(dirname(dbPath), { recursive: true });

    const legacyDb = new Database(dbPath, { create: true, strict: true });
    legacyDb.exec(`
      CREATE TABLE project_settings (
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
        updated_at TEXT NOT NULL
      );
    `);
    legacyDb
      .query(`
        INSERT INTO project_settings (project_path, theme, updated_at)
        VALUES ($project_path, 'light', $updated_at)
      `)
      .run({ project_path: projectPath, updated_at: new Date().toISOString() });
    legacyDb.close();

    const before = await getAppSettings(projectPath);
    expect(before.uiState.theme).toBe("light");
    expect(before.uiState.moduleViewMode).toBe("tree");

    await saveProjectSettings(projectPath, {
      uiState: { moduleViewMode: "list" },
    });

    const after = await getAppSettings(projectPath);
    expect(after.uiState.theme).toBe("light");
    expect(after.uiState.moduleViewMode).toBe("list");
  });
});