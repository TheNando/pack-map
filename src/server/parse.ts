import { getAppConfig } from "./utils";

async function getPackagesFromConfig() {
  const appConfig = await getAppConfig();

  if (!Array.isArray(appConfig.packages) || appConfig.packages.length === 0) {
    throw new Error("No tracked imports configured in config.json");
  }

  return appConfig.packages;
}

export type AnalyzeResult = Record<string, Record<string, string[]>>;

const IMPORT_REGEX =
  /import\s+(?:{([^}]+)}|(\*\s+as\s+\w+)|\w+)\s+from\s+['"]([^'"]+)['"]/g;

export function parseNamedImports(namedImports: string) {
  return namedImports
    .split(",")
    .map((member) => member.trim())
    .filter((member) => member.length > 0)
    .map((member) => member.split(/\s+as\s+/)[0]!.trim())
    .filter((memberName) => memberName.length > 0);
}

export async function mapImports(
  content: string,
  filename: string,
  importMap: AnalyzeResult = {},
) {
  let match;

  const appConfig = await getAppConfig();
  const hidePrefix = appConfig.hidePrefix || "";
  const relativeFilename =
    hidePrefix && filename.startsWith(hidePrefix)
      ? filename.slice(hidePrefix.length)
      : filename;

  while ((match = IMPORT_REGEX.exec(content)) !== null) {
    const packages = await getPackagesFromConfig();
    const moduleName = match[3];

    if (!moduleName || !packages.includes(moduleName)) {
      continue;
    }

    if (!importMap[moduleName]) {
      importMap[moduleName] = {};
    }

    const namedImports = match[1];
    const namespaceImport = match[2];

    if (namedImports) {
      const members = parseNamedImports(namedImports);
      for (const memberName of members) {
        if (!importMap[moduleName]![memberName]) {
          importMap[moduleName]![memberName] = [];
        }
        importMap[moduleName]![memberName]!.push(relativeFilename);
      }
    } else if (namespaceImport) {
      const namespaceName = namespaceImport.trim();
      if (!importMap[moduleName]![namespaceName]) {
        importMap[moduleName]![namespaceName] = [];
      }
      importMap[moduleName]![namespaceName]!.push(relativeFilename);
    }
  }

  return importMap;
}
