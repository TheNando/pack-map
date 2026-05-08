import { basename, extname, join, posix } from "node:path";
import type { ModuleReference } from "../shared/analyze";
import { getAppConfig, type AppConfig } from "./utils";

export interface ScannedModule extends ModuleReference {
  absolutePath: string;
  extension: string;
}

export interface ModuleScanCache {
  include: string[];
  modules: ScannedModule[];
  modulesByPath: Map<string, ScannedModule>;
  modulesByFolder: Map<string, ScannedModule[]>;
  moduleResolutionMap: Map<string, ScannedModule>;
}

const DEFAULT_INCLUDE = ["*.ts", "*.tsx"];

const normalizePosixPath = (value: string) =>
  value.replaceAll("\\", "/").replace(/^\.\//, "").replace(/^\/+/, "");

const normalizePattern = (value: string) =>
  normalizePosixPath(value).replace(/^\/+|\/+$/g, "");

function toRecursiveGlobPattern(pattern: string) {
  const normalizedPattern = normalizePosixPath(pattern);

  if (!normalizedPattern) {
    return "";
  }

  if (normalizedPattern.includes("**") || normalizedPattern.includes("/")) {
    return normalizedPattern;
  }

  return `**/${normalizedPattern}`;
}

export function isExcludedFile(filePath: string, excludePatterns: string[]) {
  const normalizedFilePath = normalizePosixPath(filePath);
  const boundedPath = `/${normalizedFilePath}/`;

  return excludePatterns.some((pattern) => {
    const normalizedPattern = normalizePattern(pattern);

    if (!normalizedPattern) {
      return false;
    }

    if (pattern.endsWith("/")) {
      return boundedPath.includes(`/${normalizedPattern}/`);
    }

    return normalizedFilePath.includes(normalizedPattern);
  });
}

function createScannedModule(
  rootDir: string,
  relativePath: string,
): ScannedModule {
  const extension = extname(relativePath);
  const folder = posix.dirname(relativePath);

  return {
    path: relativePath,
    folder: folder === "." ? "" : folder,
    fileName: basename(relativePath),
    extension,
    absolutePath: join(rootDir, relativePath),
  };
}

function createModulesByFolder(modules: ScannedModule[]) {
  return modules.reduce<Map<string, ScannedModule[]>>((folders, module) => {
    const existing = folders.get(module.folder) ?? [];
    existing.push(module);
    folders.set(module.folder, existing);
    return folders;
  }, new Map());
}

function createModuleResolutionMap(modules: ScannedModule[]) {
  const resolutionMap = new Map<string, ScannedModule>();

  for (const module of modules) {
    resolutionMap.set(module.path, module);

    const extensionlessPath = module.path.slice(0, -module.extension.length);
    resolutionMap.set(extensionlessPath, module);

    if (module.fileName.startsWith("index.")) {
      if (module.folder) {
        resolutionMap.set(module.folder, module);
        resolutionMap.set(`${module.folder}/index`, module);
      } else {
        resolutionMap.set("index", module);
      }
    }
  }

  return resolutionMap;
}

export function buildModuleScanCache(
  rootDir: string,
  appConfig: AppConfig,
): ModuleScanCache {
  const include =
    Array.isArray(appConfig.include) && appConfig.include.length > 0
      ? appConfig.include
      : DEFAULT_INCLUDE;
  const exclude = Array.isArray(appConfig.exclude) ? appConfig.exclude : [];

  const modulePaths = Array.from(
    new Set(
      include.flatMap((pattern) => {
        const recursivePattern = toRecursiveGlobPattern(pattern);

        if (!recursivePattern) {
          return [];
        }

        return Array.from(new Bun.Glob(recursivePattern).scanSync(rootDir));
      }),
    ),
  )
    .map(normalizePosixPath)
    .filter(Boolean)
    .filter((filePath) => !isExcludedFile(filePath, exclude))
    .sort((left, right) => left.localeCompare(right));

  const modules = modulePaths.map((relativePath) =>
    createScannedModule(rootDir, relativePath),
  );

  return {
    include,
    modules,
    modulesByPath: new Map(modules.map((module) => [module.path, module])),
    modulesByFolder: createModulesByFolder(modules),
    moduleResolutionMap: createModuleResolutionMap(modules),
  };
}

export async function getModuleScanCache(
  rootDir = process.cwd(),
  appConfig?: AppConfig,
) {
  const config = appConfig ?? (await getAppConfig(rootDir));
  return buildModuleScanCache(rootDir, config);
}

export function getWatchDirectories(rootDir: string, cache: ModuleScanCache) {
  const directories = new Set<string>([rootDir]);

  for (const module of cache.modules) {
    if (!module.folder) {
      continue;
    }

    const parts = module.folder.split("/").filter(Boolean);
    let currentPath = "";

    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      directories.add(join(rootDir, currentPath));
    }
  }

  return [...directories].sort((left, right) => left.localeCompare(right));
}

export function resolveInternalImport(
  source: string,
  importerPath: string,
  cache: ModuleScanCache,
) {
  const importerDirectory = posix.dirname(importerPath);
  const resolvedPath = normalizePosixPath(
    posix.normalize(
      posix.join(importerDirectory === "." ? "" : importerDirectory, source),
    ),
  );

  return cache.moduleResolutionMap.get(resolvedPath)?.path ?? resolvedPath;
}
