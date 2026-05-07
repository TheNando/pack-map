import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Package,
  ArrowUpDown,
  Download,
  FileCode,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { cn } from "./ui/utils";
import { useAnalyzeResult } from "../lib/api";
import type { ImportSourceType } from "../lib/types";

interface PackageListViewProps {
  onSelectImport?: (
    packageName: string,
    importName: string,
    sourceType: ImportSourceType,
  ) => void;
}

export function PackageListView({ onSelectImport }: PackageListViewProps) {
  const { data, isLoading, error } = useAnalyzeResult();
  const [sortBy, setSortBy] = useState<"name" | "count">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [filter, setFilter] = useState("");
  const [expandedPackages, setExpandedPackages] = useState<Set<string>>(
    new Set(),
  );

  const packages = data?.result.packages ?? [];

  const togglePackage = (packageName: string) => {
    const newExpanded = new Set(expandedPackages);
    if (newExpanded.has(packageName)) {
      newExpanded.delete(packageName);
    } else {
      newExpanded.add(packageName);
    }
    setExpandedPackages(newExpanded);
  };

  const sortedAndFilteredPackages = useMemo(
    () =>
      packages
        .map((pkg) => ({
          ...pkg,
          imports: pkg.imports
            .filter(
              (imp) =>
                pkg.name.toLowerCase().includes(filter.toLowerCase()) ||
                pkg.type.toLowerCase().includes(filter.toLowerCase()) ||
                imp.name.toLowerCase().includes(filter.toLowerCase()),
            )
            .sort((a, b) => {
              const comparison =
                sortBy === "name"
                  ? a.name.localeCompare(b.name)
                  : a.count - b.count;

              return sortOrder === "asc" ? comparison : -comparison;
            }),
        }))
        .filter((pkg) => pkg.imports.length > 0),
    [filter, packages, sortBy, sortOrder],
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="shrink-0 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Sort By</span>
          <div className="flex gap-1 bg-muted rounded-lg p-0.5">
            <button
              onClick={() => setSortBy("name")}
              className={cn(
                "px-3 py-1 text-sm rounded-md transition-colors",
                sortBy === "name"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Name
            </button>
            <button
              onClick={() => setSortBy("count")}
              className={cn(
                "px-3 py-1 text-sm rounded-md transition-colors",
                sortBy === "count"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Count
            </button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
            className="h-8 w-8"
          >
            <ArrowUpDown className="size-4" />
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm text-muted-foreground">Filter</span>
          <Input
            placeholder="Filter by package, type, or import"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="h-8"
          />
          <span className="text-xs text-muted-foreground">
            Click import name to view details
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
        {isLoading ? (
          <div className="flex h-32 items-center justify-center rounded-lg border text-sm text-muted-foreground">
            Scanning modules...
          </div>
        ) : null}

        {error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {error instanceof Error
              ? error.message
              : "Failed to load analysis."}
          </div>
        ) : null}

        {!isLoading && !error && sortedAndFilteredPackages.length === 0 ? (
          <div className="flex h-32 items-center justify-center rounded-lg border text-sm text-muted-foreground">
            No imports found for the current filter.
          </div>
        ) : null}

        {!isLoading && !error
          ? sortedAndFilteredPackages.map((pkg) => (
              <div
                key={`${pkg.type}:${pkg.name}`}
                className="border rounded-lg overflow-hidden"
              >
                <button
                  onClick={() => togglePackage(`${pkg.type}:${pkg.name}`)}
                  className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent transition-colors text-left"
                >
                  {expandedPackages.has(`${pkg.type}:${pkg.name}`) ? (
                    <ChevronDown className="size-4 text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                  )}
                  <Package className="size-4 text-muted-foreground shrink-0" />
                  <div className="flex flex-1 items-center gap-2 min-w-0">
                    <span className="text-sm truncate">{pkg.name}</span>
                    <span className="rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                      {pkg.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Download className="size-3" />
                      <span>{pkg.totalCount}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <FileCode className="size-3" />
                      <span>{pkg.totalModules}</span>
                    </div>
                  </div>
                </button>

                {expandedPackages.has(`${pkg.type}:${pkg.name}`) ? (
                  <div className="border-t bg-muted/30">
                    <div className="divide-y">
                      {pkg.imports.map((imp) => (
                        <button
                          key={imp.name}
                          onClick={() =>
                            onSelectImport?.(pkg.name, imp.name, pkg.type)
                          }
                          className="w-full flex items-center gap-2 px-3 py-2 pl-10 hover:bg-accent/50 transition-colors text-left group"
                        >
                          <span className="flex-1 text-sm group-hover:text-primary group-hover:underline">
                            {imp.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            ({imp.count})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ))
          : null}
      </div>
    </div>
  );
}
