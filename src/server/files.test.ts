import { describe, expect, test } from "bun:test";
import {
  getWatchDirectories,
  isExcludedFile,
  type ModuleScanCache,
} from "./files";

describe("isExcludedFile", () => {
  test("returns true when the file path contains an excluded pattern", () => {
    expect(
      isExcludedFile("/repo/src/node_modules/example/index.ts", [
        "/node_modules/",
      ]),
    ).toBe(true);
  });

  test("returns false when the file path does not contain an excluded pattern", () => {
    expect(
      isExcludedFile("/repo/src/components/Button.tsx", ["/node_modules/"]),
    ).toBe(false);
  });

  test("supports multiple exclude patterns", () => {
    expect(
      isExcludedFile("/repo/src/generated/types.ts", [
        "/node_modules/",
        "/generated/",
      ]),
    ).toBe(true);
  });
});

describe("getWatchDirectories", () => {
  test("returns root and nested module folders", () => {
    const cache = {
      include: ["*.ts", "*.tsx"],
      modules: [
        {
          absolutePath: "/repo/src/App.tsx",
          extension: ".tsx",
          fileName: "App.tsx",
          folder: "src",
          path: "src/App.tsx",
        },
        {
          absolutePath: "/repo/src/lib/helper.ts",
          extension: ".ts",
          fileName: "helper.ts",
          folder: "src/lib",
          path: "src/lib/helper.ts",
        },
      ],
      modulesByFolder: new Map(),
      modulesByPath: new Map(),
      moduleResolutionMap: new Map(),
    } satisfies ModuleScanCache;

    expect(getWatchDirectories("/repo", cache)).toEqual([
      "/repo",
      "/repo/src",
      "/repo/src/lib",
    ]);
  });
});
