export type ImportSourceType = "external" | "internal";

export interface ModuleReference {
  path: string;
  folder: string;
  fileName: string;
}

export type ModuleReferenceMap = Record<
  string,
  Record<string, ModuleReference[]>
>;

export interface ImportItemSummary {
  name: string;
  count: number;
}

export interface PackageImportSummary {
  name: string;
  type: ImportSourceType;
  totalCount: number;
  totalModules: number;
  imports: ImportItemSummary[];
}

export interface FileStructureSummary {
  include: string[];
  moduleCount: number;
  folderCount: number;
}

export interface AnalyzeMeta {
  rootDir: string;
  updatedAt: string;
  watchEnabled: boolean;
}

export interface AnalyzeResult {
  meta: AnalyzeMeta;
  fileStructure: FileStructureSummary;
  imports: Record<ImportSourceType, ModuleReferenceMap>;
  packages: PackageImportSummary[];
}

export interface AnalyzeResponse {
  result: AnalyzeResult;
}
