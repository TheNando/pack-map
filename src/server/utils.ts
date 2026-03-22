type AppConfig = {
  src?: string[];
  exclude?: string[];
  hidePrefix?: string;
  packages?: string[];
};

let appConfig: AppConfig;

export const getAppConfig = async () => {
  if (appConfig) {
    return appConfig;
  }

  const configFile = Bun.file(new URL("../../config.json", import.meta.url));
  appConfig = (await configFile.json()) as AppConfig;

  return appConfig;
};
