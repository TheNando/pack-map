export interface AppConfig {
  include?: string[];
  exclude?: string[];
}

export interface ResolvedAppConfig {
  include: string[];
  exclude: string[];
}

export type ThemeMode = "light" | "dark";

export type SortKey = "name" | "count";

export type SortDirection = "asc" | "desc";

export type ModuleViewMode = "tree" | "list";

export interface ProjectUiState {
  theme: ThemeMode;
  sortBy: SortKey;
  sortOrder: SortDirection;
  filter: string;
  showFilterPanel: boolean;
  showInternal: boolean;
  showExternal: boolean;
  moduleViewMode: ModuleViewMode;
}

export interface AppSettingsResponse {
  projectPath: string;
  config: ResolvedAppConfig;
  uiState: ProjectUiState;
}

export interface UpdateAppSettingsRequest {
  config?: AppConfig;
  uiState?: Partial<ProjectUiState>;
}

export const DEFAULT_APP_CONFIG: ResolvedAppConfig = {
  include: ["*.ts", "*.tsx"],
  exclude: ["/node_modules/", "/dist/"],
};

export const DEFAULT_PROJECT_UI_STATE: ProjectUiState = {
  theme: "dark",
  sortBy: "name",
  sortOrder: "asc",
  filter: "",
  showFilterPanel: false,
  showInternal: false,
  showExternal: true,
  moduleViewMode: "tree",
};