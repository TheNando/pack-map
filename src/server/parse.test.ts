import { describe, expect, test } from "bun:test";
import { extractImports, parseImportClause } from "./parse";

describe("parseImportClause", () => {
  test("parses default, named, and aliased imports", () => {
    expect(
      parseImportClause("React, { type ReactNode, useMemo as memoized }"),
    ).toEqual(["ReactNode", "useMemo", "default"]);
  });

  test("parses namespace imports", () => {
    expect(parseImportClause("* as React")).toEqual(["*"]);
  });

  test("marks side-effect imports", () => {
    expect(parseImportClause()).toEqual(["(side-effect)"]);
  });
});

describe("extractImports", () => {
  test("captures static and dynamic import sources", () => {
    const imports = extractImports(`
      import React from "react";
      import { Button } from "@mui/material";
      await import("./feature");
      import "./styles.css";
    `);

    expect(imports).toEqual([
      { source: "react", names: ["default"] },
      { source: "@mui/material", names: ["Button"] },
      { source: "./styles.css", names: ["(side-effect)"] },
      { source: "./feature", names: ["(dynamic)"] },
    ]);
  });
});