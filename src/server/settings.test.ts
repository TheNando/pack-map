import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
});