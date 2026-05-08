import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Package,
  ArrowUpDown,
  Download,
  FileCode,
  Filter,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { cn } from "./ui/utils";
import { useAnalyzeResult } from "../lib/api";
import { useAppSettings } from "../lib/settings";
import type { ImportSourceType, PackageImportSummary } from "../lib/types";

type PackageListFilters = {
  filter: string;
  showExternal: boolean;
  showInternal: boolean;
  sortBy: "name" | "count";
  sortOrder: "asc" | "desc";
};

function parseRegexFilter(filter: string) {
  const match = filter.match(/^\/(.+)\/([a-z]*)$/i);

  if (!match) {
    return null;
  }

  const [, pattern, flags] = match;

  if (pattern === undefined) {
    return null;
  }

  try {
    return new RegExp(pattern, flags);
  } catch {
    return null;
  }
}

function createFilterMatcher(filter: string) {
  const normalizedFilter = filter.trim();

  if (!normalizedFilter) {
    return () => true;
  }

  const regex = parseRegexFilter(normalizedFilter);

  if (regex) {
    return (value: string) => regex.test(value);
  }

  const lowercaseFilter = normalizedFilter.toLowerCase();

  return (value: string) => value.toLowerCase().includes(lowercaseFilter);
}

export function getVisiblePackages(
  packages: PackageImportSummary[],
  { filter, showExternal, showInternal, sortBy, sortOrder }: PackageListFilters,
) {
  const matchesFilter = createFilterMatcher(filter);

  return packages
    .filter((pkg) => {
      if (pkg.type === "internal" && !showInternal) return false;
      if (pkg.type === "external" && !showExternal) return false;
      return true;
    })
    .map((pkg) => ({
      ...pkg,
      imports: pkg.imports
        .filter(
          (imp) =>
            matchesFilter(pkg.name) ||
            matchesFilter(pkg.type) ||
            matchesFilter(imp.name),
        )
        .sort((a, b) => {
          const comparison =
            sortBy === "name"
              ? a.name.localeCompare(b.name)
              : a.count - b.count;

          return sortOrder === "asc" ? comparison : -comparison;
        }),
    }))
    .filter((pkg) => pkg.imports.length > 0)
    .sort((a, b) => {
      const comparison =
        sortBy === "name"
          ? a.name.localeCompare(b.name)
          : a.totalCount - b.totalCount;

      if (comparison !== 0) {
        return sortOrder === "asc" ? comparison : -comparison;
      }

      return a.name.localeCompare(b.name);
    });
}

interface PackageListViewProps {
  onSelectImport?: (
    packageName: string,
    importName: string,
    sourceType: ImportSourceType,
  ) => void;
  onVisiblePackagesChange?: (packages: PackageImportSummary[]) => void;
}

interface VisibilityToggleButtonProps {
  label: string;
  pressed: boolean;
  onPressedChange: () => void;
}

function VisibilityToggleButton({
  label,
  pressed,
  onPressedChange,
}: VisibilityToggleButtonProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onPressedChange}
      aria-pressed={pressed}
      className={cn(
        "h-8 justify-center rounded-md border font-medium transition-all",
        pressed
          ? "border-border bg-primary/75 text-foreground shadow-sm"
          : "border-transparent text-muted-foreground",
      )}
    >
      {pressed ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
      <span className="text-sm">{label}</span>
    </Button>
  );
}

export function PackageListView({
  onSelectImport,
  onVisiblePackagesChange,
}: PackageListViewProps) {
  const { data, isLoading, error } = useAnalyzeResult();
  const [expandedPackages, setExpandedPackages] = useState<Set<string>>(
    new Set(),
  );
  const packageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lastViewedPackageKeyRef = useRef<string | null>(null);
  const { uiState, updateUiState } = useAppSettings();

  const packages = data?.result.packages ?? [];
  const {
    filter,
    showExternal,
    showFilterPanel,
    showInternal,
    sortBy,
    sortOrder,
  } = uiState;

  useEffect(() => {
    if (!lastViewedPackageKeyRef.current) {
      return;
    }

    const frameId = requestAnimationFrame(() => {
      const packageNode = packageRefs.current[lastViewedPackageKeyRef.current!];
      packageNode?.scrollIntoView({ block: "nearest" });
    });

    return () => cancelAnimationFrame(frameId);
  }, [sortBy, sortOrder]);

  const togglePackage = (packageName: string) => {
    lastViewedPackageKeyRef.current = packageName;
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
      getVisiblePackages(packages, {
        filter,
        showExternal,
        showInternal,
        sortBy,
        sortOrder,
      }),
    [filter, packages, showExternal, showInternal, sortBy, sortOrder],
  );

  useEffect(() => {
    onVisiblePackagesChange?.(sortedAndFilteredPackages);
  }, [onVisiblePackagesChange, sortedAndFilteredPackages]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      {/* Hint and Filter Button */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          Click import name to view details
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => updateUiState({ showFilterPanel: !showFilterPanel })}
          className={cn("h-8 w-8", showFilterPanel && "bg-accent")}
        >
          <Filter className="size-4" />
        </Button>
      </div>

      {/* Filter panel */}
      {showFilterPanel && (
        <div className="flex flex-col gap-3 pb-3 border-b">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Sort By</span>
            <div className="flex gap-1 bg-muted rounded-lg p-0.5">
              <button
                onClick={() => updateUiState({ sortBy: "name" })}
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
                onClick={() => updateUiState({ sortBy: "count" })}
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
              onClick={() =>
                updateUiState({
                  sortOrder: sortOrder === "asc" ? "desc" : "asc",
                })
              }
              className="h-8 w-8"
            >
              <ArrowUpDown className="size-4" />
            </Button>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm text-muted-foreground">Filter</span>
            <Input
              placeholder="Filter by package or import"
              value={filter}
              onChange={(e) => updateUiState({ filter: e.target.value })}
              className="h-8"
            />
            <span className="text-xs text-muted-foreground">
              Plain text search or regex with slashes, e.g. /@pack-A|my-import/i
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm text-muted-foreground">
              Visible package types
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-lg border bg-muted/40 p-1">
              <VisibilityToggleButton
                label="External"
                pressed={showExternal}
                onPressedChange={() =>
                  updateUiState({ showExternal: !showExternal })
                }
              />
              <VisibilityToggleButton
                label="Internal"
                pressed={showInternal}
                onPressedChange={() =>
                  updateUiState({ showInternal: !showInternal })
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* Loading, Error, and Zero States */}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pb-3">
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

        {/* Package List */}
        {!isLoading && !error
          ? sortedAndFilteredPackages.map((pkg) => {
              const packageKey = `${pkg.type}:${pkg.name}`;

              return (
                <div
                  key={packageKey}
                  ref={(node) => {
                    packageRefs.current[packageKey] = node;
                  }}
                  className="border rounded-lg overflow-hidden"
                >
                  <button
                    onClick={() => togglePackage(packageKey)}
                    className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent transition-colors text-left"
                  >
                    {expandedPackages.has(packageKey) ? (
                      <ChevronDown className="size-4 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                    )}
                    <Package className="size-4 text-muted-foreground shrink-0" />
                    <div className="flex min-w-0 flex-1 items-center">
                      <span className="truncate text-sm">{pkg.name}</span>
                    </div>
                    <div className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Download className="size-3" />
                        <span>{pkg.totalCount}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <FileCode className="size-3" />
                        <span>{pkg.totalModules}</span>
                      </div>
                      <span className="rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                        {pkg.type === "external" ? "EXT" : "INT"}
                      </span>
                    </div>
                  </button>

                  {/* Package Import List */}
                  {expandedPackages.has(packageKey) ? (
                    <div className="border-t bg-muted/30">
                      <div className="divide-y">
                        {pkg.imports.map((imp) => (
                          <button
                            key={imp.name}
                            onClick={() => {
                              lastViewedPackageKeyRef.current = packageKey;
                              onSelectImport?.(pkg.name, imp.name, pkg.type);
                            }}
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
              );
            })
          : null}
      </div>
    </div>
  );
}
