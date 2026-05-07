import type {
  ImportSourceType,
  ModuleReference,
  ModuleReferenceMap,
} from "../shared/analyze";
import type { ModuleScanCache, ScannedModule } from "./files";
import { resolveInternalImport } from "./files";

export type AnalyzeImportMap = Record<ImportSourceType, ModuleReferenceMap>;

const STATIC_IMPORT_REGEX =
  /\bimport\s+(?:(?:type\s+)?([\s\S]*?)\s+from\s+)?["']([^"']+)["'];?/g;
const DYNAMIC_IMPORT_REGEX = /\bimport\(\s*["']([^"']+)["']\s*\)/g;

function addModuleReference(
  importMap: ModuleReferenceMap,
  moduleName: string,
  importName: string,
  moduleReference: ModuleReference,
) {
  if (!importMap[moduleName]) {
    importMap[moduleName] = {};
  }

  if (!importMap[moduleName]![importName]) {
    importMap[moduleName]![importName] = [];
  }

  const existingEntries = importMap[moduleName]![importName]!;

  if (!existingEntries.some((entry) => entry.path === moduleReference.path)) {
    existingEntries.push(moduleReference);
  }
}

export function createEmptyImportMap(): AnalyzeImportMap {
  return {
    external: {},
    internal: {},
  };
}

export function parseImportClause(clause?: string | null) {
  if (!clause || clause.trim().length === 0) {
    return ["(side-effect)"];
  }

  const importNames = new Set<string>();
  const namedImportMatch = clause.match(/\{([\s\S]*?)\}/);

  if (namedImportMatch) {
    const members = namedImportMatch[1]!
      .split(",")
      .map((member) => member.trim())
      .filter(Boolean)
      .map((member) => member.replace(/^type\s+/, ""))
      .map((member) => member.split(/\s+as\s+/)[0]!.trim())
      .filter(Boolean);

    for (const member of members) {
      importNames.add(member);
    }
  }

  const remainingClause = clause.replace(/\{[\s\S]*?\}/, "");
  const remainingParts = remainingClause
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part.replace(/^type\s+/, ""));

  for (const part of remainingParts) {
    if (part.startsWith("* as ")) {
      importNames.add("*");
      continue;
    }

    importNames.add("default");
  }

  return importNames.size > 0 ? [...importNames] : ["default"];
}

export function extractImports(content: string) {
  const imports: Array<{ source: string; names: string[] }> = [];

  STATIC_IMPORT_REGEX.lastIndex = 0;
  DYNAMIC_IMPORT_REGEX.lastIndex = 0;

  let staticMatch: RegExpExecArray | null;

  while ((staticMatch = STATIC_IMPORT_REGEX.exec(content)) !== null) {
    const [, clause, source] = staticMatch;

    if (!source) {
      continue;
    }

    imports.push({
      source,
      names: parseImportClause(clause),
    });
  }

  let dynamicMatch: RegExpExecArray | null;

  while ((dynamicMatch = DYNAMIC_IMPORT_REGEX.exec(content)) !== null) {
    const [, source] = dynamicMatch;

    if (!source) {
      continue;
    }

    imports.push({
      source,
      names: ["(dynamic)"],
    });
  }

  return imports;
}

export function mapImportsForModule(
  content: string,
  module: ScannedModule,
  cache: ModuleScanCache,
  importMap: AnalyzeImportMap = createEmptyImportMap(),
) {
  const moduleReference: ModuleReference = {
    path: module.path,
    folder: module.folder,
    fileName: module.fileName,
  };

  for (const importedModule of extractImports(content)) {
    const sourceType: ImportSourceType = importedModule.source.startsWith(".")
      ? "internal"
      : "external";
    const moduleName =
      sourceType === "internal"
        ? resolveInternalImport(importedModule.source, module.path, cache)
        : importedModule.source;

    for (const importName of importedModule.names) {
      addModuleReference(
        importMap[sourceType],
        moduleName,
        importName,
        moduleReference,
      );
    }
  }

  return importMap;
}
