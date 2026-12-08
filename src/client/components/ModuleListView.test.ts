import { describe, expect, test } from "bun:test";
import { getSortedModules } from "./ModuleListView";
import type { ModuleReference } from "../lib/types";

function moduleRef(path: string): ModuleReference {
  const slash = path.lastIndexOf("/");
  return {
    path,
    folder: slash === -1 ? "" : path.slice(0, slash),
    fileName: slash === -1 ? path : path.slice(slash + 1),
  };
}

describe("getSortedModules", () => {
  test("sorts modules alphabetically by full path", () => {
    const modules = [
      moduleRef("src/server/parse.ts"),
      moduleRef("src/client/lib/api.tsx"),
      moduleRef("src/client/App.tsx"),
      moduleRef("src/index.ts"),
    ];

    expect(getSortedModules(modules).map((module) => module.path)).toEqual([
      "src/client/App.tsx",
      "src/client/lib/api.tsx",
      "src/index.ts",
      "src/server/parse.ts",
    ]);
  });

  test("orders root-level files among nested paths by name", () => {
    const modules = [
      moduleRef("src/index.ts"),
      moduleRef("build.ts"),
      moduleRef("tests/setup.ts"),
    ];

    expect(getSortedModules(modules).map((module) => module.path)).toEqual([
      "build.ts",
      "src/index.ts",
      "tests/setup.ts",
    ]);
  });

  test("does not mutate the input array", () => {
    const modules = [moduleRef("b.ts"), moduleRef("a.ts")];

    getSortedModules(modules);

    expect(modules.map((module) => module.path)).toEqual(["b.ts", "a.ts"]);
  });
});
