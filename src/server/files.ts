import { readdir } from "node:fs/promises";
import { join, normalize } from "node:path";
import { getAppConfig } from "./utils";

const isTypeScriptFile = (file: string) => {
  return file.endsWith(".ts") || file.endsWith(".tsx");
};

const normalizeForComparison = (value: string) => {
  return normalize(value).replaceAll("\\", "/");
};

export function isExcludedFile(filePath: string, excludePatterns: string[]) {
  const normalizedFilePath = normalizeForComparison(filePath);

  return excludePatterns.some((pattern) =>
    normalizedFilePath.includes(normalizeForComparison(pattern)),
  );
}

async function getFileScanConfig() {
  const appConfig = await getAppConfig();

  if (!Array.isArray(appConfig.src) || appConfig.src.length === 0) {
    throw new Error("No source directories configured in config.json");
  }

  return {
    src: appConfig.src,
    exclude: Array.isArray(appConfig.exclude) ? appConfig.exclude : [],
    hidePrefix: appConfig.hidePrefix || "",
  };
}

export async function getTypeScriptFiles() {
  const { src: directories, exclude, hidePrefix } = await getFileScanConfig();

  const fileGroups = await Promise.all(
    directories.map(async (directory) => {
      const basePath = normalize(directory);

      try {
        const files = await readdir(basePath, {
          recursive: true,
        });

        return files
          .map((file) => join(basePath, file))
          .filter(
            (filePath) =>
              isTypeScriptFile(filePath) && !isExcludedFile(filePath, exclude),
          );
      } catch (error) {
        throw new Error(`Error resolving path ${basePath}: ${error}`);
      }
    }),
  );

  return [...new Set(fileGroups.flat())];
}
