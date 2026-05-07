import { afterEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { analyze } from "./analyze";

const tempDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

async function createFixtureProject() {
  const rootDir = await mkdtemp(join(tmpdir(), "pack-map-"));
  tempDirectories.push(rootDir);

  await mkdir(join(rootDir, "src/lib"), { recursive: true });

  await writeFile(
    join(rootDir, "src/App.tsx"),
    [
      'import React from "react";',
      'import { Button } from "@mui/material";',
      'import { helper } from "./lib/helper";',
      "",
      "export function App() {",
      "  return <Button>{helper(null)}</Button>;",
      "}",
    ].join("\n"),
  );

  await writeFile(
    join(rootDir, "src/lib/helper.ts"),
    [
      'import type { ReactNode } from "react";',
      "",
      "export function helper(node: ReactNode) {",
      "  return node;",
      "}",
    ].join("\n"),
  );

  await writeFile(
    join(rootDir, "src/ignored.js"),
    'import { neverUsed } from "left-pad";',
  );

  return rootDir;
}

describe("analyze", () => {
  test("builds module and import caches from the execution directory", async () => {
    const rootDir = await createFixtureProject();

    const result = await analyze(
      rootDir,
      {
        include: ["*.ts", "*.tsx"],
        exclude: ["/node_modules/"],
      },
      { watchEnabled: true },
    );

    expect(result.meta.rootDir).toBe(rootDir);
    expect(result.meta.watchEnabled).toBe(true);
    expect(Date.parse(result.meta.updatedAt)).not.toBeNaN();

    expect(result.fileStructure.include).toEqual(["*.ts", "*.tsx"]);
    expect(result.fileStructure.moduleCount).toBe(2);
    expect(result.fileStructure.folderCount).toBe(2);

    expect(result.imports.external["@mui/material"]?.Button).toEqual([
      {
        path: "src/App.tsx",
        folder: "src",
        fileName: "App.tsx",
      },
    ]);

    expect(result.imports.external.react?.default?.[0]?.path).toBe(
      "src/App.tsx",
    );
    expect(result.imports.external.react?.ReactNode?.[0]?.path).toBe(
      "src/lib/helper.ts",
    );
    expect(
      result.imports.internal["src/lib/helper.ts"]?.helper?.[0]?.path,
    ).toBe("src/App.tsx");
    expect(result.imports.external["left-pad"]).toBeUndefined();

    expect(
      result.packages.find((entry) => entry.name === "@mui/material"),
    ).toEqual({
      name: "@mui/material",
      type: "external",
      totalCount: 1,
      totalModules: 1,
      imports: [{ name: "Button", count: 1 }],
    });
  });
});
