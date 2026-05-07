import { existsSync } from "node:fs";
import { join } from "node:path";
import bundledConfig from "../../config.json";

export type AppConfig = {
  include?: string[];
  exclude?: string[];
  src?: string[];
  hidePrefix?: string;
  packages?: string[];
};

const DEFAULT_INCLUDE = ["*.ts", "*.tsx"];

let appConfig: AppConfig | undefined;

function withDefaults(config: AppConfig): AppConfig {
  return {
    ...config,
    include:
      Array.isArray(config.include) && config.include.length > 0
        ? config.include
        : DEFAULT_INCLUDE,
    exclude: Array.isArray(config.exclude) ? config.exclude : [],
  };
}

export const getAppConfig = async () => {
  if (appConfig) {
    return appConfig;
  }

  const runtimeConfigPath = join(process.cwd(), "config.json");

  if (existsSync(runtimeConfigPath)) {
    const runtimeConfig = (await Bun.file(
      runtimeConfigPath,
    ).json()) as AppConfig;
    appConfig = withDefaults({
      ...(bundledConfig as AppConfig),
      ...runtimeConfig,
    });
    return appConfig;
  }

  appConfig = withDefaults(bundledConfig as AppConfig);

  return appConfig;
};

export function resetAppConfigForTests() {
  appConfig = undefined;
}
