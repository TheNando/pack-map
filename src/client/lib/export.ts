import type {
  AnalyzeResult,
  ImportSourceType,
  ModuleReference,
  PackageImportSummary,
} from "./types";

const SOURCE_TYPE_ORDER: ImportSourceType[] = ["external", "internal"];

export function hasImportMapData(imports: AnalyzeResult["imports"]) {
  return SOURCE_TYPE_ORDER.some((sourceType) =>
    Object.values(imports[sourceType]).some((members) =>
      Object.values(members).some((references) => references.length > 0),
    ),
  );
}

export function buildImportMapCsv(imports: AnalyzeResult["imports"]) {
  const rows = [["Source Type", "Package", "Member", "File"]];

  for (const sourceType of SOURCE_TYPE_ORDER) {
    for (const [packageName, members] of Object.entries(
      imports[sourceType],
    ).sort(([left], [right]) => left.localeCompare(right))) {
      for (const [memberName, references] of Object.entries(members).sort(
        ([left], [right]) => left.localeCompare(right),
      )) {
        for (const filePath of getUniqueSortedPaths(references)) {
          rows.push([sourceType, packageName, memberName, filePath]);
        }
      }
    }
  }

  return rows.map((row) => row.map(escapeCsvValue).join(",")).join("\n");
}

export function buildPackageViewCsv(packages: PackageImportSummary[]) {
  const rows = [
    [
      "Source Type",
      "Package",
      "Import",
      "Import Count",
      "Package Import Count",
      "Package Module Count",
    ],
  ];

  for (const pkg of packages) {
    for (const item of pkg.imports) {
      rows.push([
        pkg.type,
        pkg.name,
        item.name,
        String(item.count),
        String(pkg.totalCount),
        String(pkg.totalModules),
      ]);
    }
  }

  return rows.map((row) => row.map(escapeCsvValue).join(",")).join("\n");
}

export function downloadCsvFile(csv: string, fileName: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function getUniqueSortedPaths(references: ModuleReference[]) {
  return [...new Set(references.map((reference) => reference.path))].sort(
    (a, b) => a.localeCompare(b),
  );
}

function escapeCsvValue(value: string) {
  if (!/[",\n\r]/.test(value)) {
    return value;
  }

  return `"${value.replaceAll('"', '""')}"`;
}
