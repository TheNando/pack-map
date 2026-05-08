import type {
  AnalyzeResult,
  ImportSourceType,
  ModuleReferenceMap,
  PackageImportSummary,
} from "../shared/analyze";
import { getModuleScanCache } from "./files";
import { createEmptyImportMap, mapImportsForModule } from "./parse";
import type { AppConfig } from "./utils";

const SOURCE_TYPE_ORDER: Record<ImportSourceType, number> = {
  external: 0,
  internal: 1,
};

function buildPackageSummaries(
  type: ImportSourceType,
  importsByModule: ModuleReferenceMap,
) {
  return Object.entries(importsByModule).map<PackageImportSummary>(
    ([name, imports]) => {
      const importSummaries = Object.entries(imports)
        .map(([importName, modules]) => ({
          name: importName,
          count: modules.length,
        }))
        .sort(
          (left, right) =>
            right.count - left.count || left.name.localeCompare(right.name),
        );

      const uniqueModulePaths = new Set(
        Object.values(imports)
          .flat()
          .map((module) => module.path),
      );

      return {
        name,
        type,
        totalCount: importSummaries.length,
        totalModules: uniqueModulePaths.size,
        imports: importSummaries,
      };
    },
  );
}

export async function analyze(
  rootDir = process.cwd(),
  appConfig?: AppConfig,
  options?: { watchEnabled?: boolean },
): Promise<AnalyzeResult> {
  const cache = await getModuleScanCache(rootDir, appConfig);
  const importMap = createEmptyImportMap();

  for (const module of cache.modules) {
    const content = await Bun.file(module.absolutePath).text();
    mapImportsForModule(content, module, cache, importMap);
  }

  const packages = [
    ...buildPackageSummaries("external", importMap.external),
    ...buildPackageSummaries("internal", importMap.internal),
  ].sort(
    (left, right) =>
      SOURCE_TYPE_ORDER[left.type] - SOURCE_TYPE_ORDER[right.type] ||
      left.name.localeCompare(right.name),
  );

  return {
    meta: {
      rootDir,
      updatedAt: new Date().toISOString(),
      watchEnabled: options?.watchEnabled ?? false,
    },
    fileStructure: {
      include: cache.include,
      moduleCount: cache.modules.length,
      folderCount: cache.modulesByFolder.size,
    },
    imports: importMap,
    packages,
  };
}
