import { describe, expect, test } from "bun:test";
import { getVisiblePackages } from "./PackageListView";
import type { PackageImportSummary } from "../lib/types";

const packages: PackageImportSummary[] = [
  {
    name: "cmd/ui/src/views/Explore/Explore.utils",
    type: "internal",
    totalCount: 1,
    totalModules: 1,
    imports: [{ name: "dataCollectionMessage", count: 1 }],
  },
  {
    name: "react",
    type: "external",
    totalCount: 1,
    totalModules: 1,
    imports: [{ name: "useMemo", count: 1 }],
  },
  {
    name: "@mui/material",
    type: "external",
    totalCount: 2,
    totalModules: 1,
    imports: [
      { name: "Button", count: 1 },
      { name: "doodle-ui-theme", count: 1 },
    ],
  },
];

describe("getVisiblePackages", () => {
  test("hides internal packages based on package type, even when the resolved path does not look relative", () => {
    expect(
      getVisiblePackages(packages, {
        filter: "",
        showExternal: true,
        showInternal: false,
        sortBy: "name",
        sortOrder: "asc",
      }).map((pkg) => pkg.name),
    ).toEqual(["@mui/material", "react"]);
  });

  test("shows internal packages when internal visibility is enabled", () => {
    expect(
      getVisiblePackages(packages, {
        filter: "",
        showExternal: true,
        showInternal: true,
        sortBy: "name",
        sortOrder: "asc",
      }).map((pkg) => pkg.name),
    ).toEqual([
      "@mui/material",
      "cmd/ui/src/views/Explore/Explore.utils",
      "react",
    ]);
  });

  test("supports plain-text filtering against package and import names", () => {
    expect(
      getVisiblePackages(packages, {
        filter: "button",
        showExternal: true,
        showInternal: true,
        sortBy: "name",
        sortOrder: "asc",
      }).map((pkg) => pkg.name),
    ).toEqual(["@mui/material"]);
  });

  test("supports regex filtering with slash-delimited expressions", () => {
    expect(
      getVisiblePackages(packages, {
        filter: "/@mui|doodle-ui/i",
        showExternal: true,
        showInternal: true,
        sortBy: "name",
        sortOrder: "asc",
      }).map((pkg) => pkg.name),
    ).toEqual(["@mui/material"]);
  });
});
