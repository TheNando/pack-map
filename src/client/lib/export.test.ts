import { describe, expect, test } from "bun:test";
import {
  buildImportMapCsv,
  buildModuleListExport,
  buildPackageViewCsv,
  getModuleListExportFileName,
  hasImportMapData,
} from "./export";
import type { ModuleReference } from "./types";

function moduleRef(path: string): ModuleReference {
  const slash = path.lastIndexOf("/");
  return {
    path,
    folder: slash === -1 ? "" : path.slice(0, slash),
    fileName: slash === -1 ? path : path.slice(slash + 1),
  };
}

describe("hasImportMapData", () => {
  test("returns false when both source maps are empty", () => {
    expect(
      hasImportMapData({
        external: {},
        internal: {},
      }),
    ).toBe(false);
  });

  test("returns true when either source map has references", () => {
    expect(
      hasImportMapData({
        external: {
          react: {
            default: [
              { path: "src/App.tsx", folder: "src", fileName: "App.tsx" },
            ],
          },
        },
        internal: {},
      }),
    ).toBe(true);
  });
});

describe("buildImportMapCsv", () => {
  test("includes source type and one row per unique file path", () => {
    expect(
      buildImportMapCsv({
        external: {
          "@mui/material": {
            Button: [
              { path: "src/App.tsx", folder: "src", fileName: "App.tsx" },
              { path: "src/App.tsx", folder: "src", fileName: "App.tsx" },
              { path: "src/Form.tsx", folder: "src", fileName: "Form.tsx" },
            ],
          },
        },
        internal: {
          "src/lib/utils": {
            helper: [
              { path: "src/index.ts", folder: "src", fileName: "index.ts" },
            ],
          },
        },
      }),
    ).toBe(
      [
        "Source Type,Package,Member,File",
        "external,@mui/material,Button,src/App.tsx",
        "external,@mui/material,Button,src/Form.tsx",
        "internal,src/lib/utils,helper,src/index.ts",
      ].join("\n"),
    );
  });

  test("escapes csv values that contain quotes or commas", () => {
    expect(
      buildImportMapCsv({
        external: {
          "@scope/pkg,ui": {
            'Button "Primary"': [
              {
                path: "src/forms,dialog.tsx",
                folder: "src",
                fileName: "forms,dialog.tsx",
              },
            ],
          },
        },
        internal: {},
      }),
    ).toBe(
      [
        "Source Type,Package,Member,File",
        'external,"@scope/pkg,ui","Button ""Primary""","src/forms,dialog.tsx"',
      ].join("\n"),
    );
  });
});

describe("buildPackageViewCsv", () => {
  test("exports the visible package list in its current order", () => {
    expect(
      buildPackageViewCsv([
        {
          name: "@mui/material",
          type: "external",
          totalCount: 2,
          totalModules: 3,
          imports: [
            { name: "Button", count: 4 },
            { name: "TextField", count: 2 },
          ],
        },
        {
          name: "src/lib/utils",
          type: "internal",
          totalCount: 1,
          totalModules: 1,
          imports: [{ name: "helper", count: 1 }],
        },
      ]),
    ).toBe(
      [
        "Source Type,Package,Import,Import Count,Package Import Count,Package Module Count",
        "external,@mui/material,Button,4,2,3",
        "external,@mui/material,TextField,2,2,3",
        "internal,src/lib/utils,helper,1,1,1",
      ].join("\n"),
    );
  });

  test("escapes visible package values that contain quotes or commas", () => {
    expect(
      buildPackageViewCsv([
        {
          name: "@scope/pkg,ui",
          type: "external",
          totalCount: 1,
          totalModules: 2,
          imports: [{ name: 'Button "Primary"', count: 7 }],
        },
      ]),
    ).toBe(
      [
        "Source Type,Package,Import,Import Count,Package Import Count,Package Module Count",
        'external,"@scope/pkg,ui","Button ""Primary""",7,1,2',
      ].join("\n"),
    );
  });
});

describe("buildModuleListExport", () => {
  test("starts with the package and import, then sorted module paths", () => {
    expect(
      buildModuleListExport("react", "useState", [
        moduleRef("src/client/lib/settings.tsx"),
        moduleRef("src/client/App.tsx"),
        moduleRef("src/client/lib/api.tsx"),
      ]),
    ).toBe(
      [
        "react: useState",
        "src/client/App.tsx",
        "src/client/lib/api.tsx",
        "src/client/lib/settings.tsx",
        "",
      ].join("\n"),
    );
  });

  test("lists each module path once", () => {
    expect(
      buildModuleListExport("react", "default", [
        moduleRef("src/App.tsx"),
        moduleRef("src/App.tsx"),
      ]),
    ).toBe("react: default\nsrc/App.tsx\n");
  });

  test("returns only the header line when there are no modules", () => {
    expect(buildModuleListExport("react", "useState", [])).toBe(
      "react: useState\n",
    );
  });
});

describe("getModuleListExportFileName", () => {
  test("joins package and import name", () => {
    expect(getModuleListExportFileName("react", "useState")).toBe(
      "react-useState-modules.txt",
    );
  });

  test("replaces characters that are unsafe in file names", () => {
    expect(
      getModuleListExportFileName("@tanstack/react-query", "useQuery"),
    ).toBe("tanstack-react-query-useQuery-modules.txt");
    expect(getModuleListExportFileName("src/lib/helper.ts", "default")).toBe(
      "src-lib-helper.ts-default-modules.txt",
    );
  });

  test("names the special members", () => {
    expect(getModuleListExportFileName("react", "*")).toBe(
      "react-namespace-modules.txt",
    );
    expect(getModuleListExportFileName("./styles.css", "(side-effect)")).toBe(
      "styles.css-side-effect-modules.txt",
    );
    expect(getModuleListExportFileName("./page", "(dynamic)")).toBe(
      "page-dynamic-modules.txt",
    );
  });
});
