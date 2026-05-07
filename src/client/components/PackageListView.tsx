import { useState } from "react";
import { ChevronDown, ChevronRight, Package, ArrowUpDown, Download, FileCode } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { cn } from "./ui/utils";

interface ImportItem {
  name: string;
  count: number;
}

interface PackageImport {
  name: string;
  totalCount: number;
  totalModules: number;
  imports: ImportItem[];
}

const mockPackages: PackageImport[] = [
  {
    name: "@mui/material",
    totalCount: 14,
    totalModules: 247,
    imports: [
      { name: "Accordion", count: 12 },
      { name: "Alert", count: 54 },
      { name: "Box", count: 203 },
      { name: "Button", count: 187 },
      { name: "Chip", count: 89 },
      { name: "Dialog", count: 28 },
      { name: "DialogActions", count: 24 },
      { name: "DialogContent", count: 26 },
      { name: "DialogTitle", count: 27 },
      { name: "Drawer", count: 15 },
      { name: "IconButton", count: 142 },
      { name: "TextField", count: 98 },
      { name: "Tooltip", count: 76 },
      { name: "Typography", count: 168 },
    ],
  },
  {
    name: "@radix-ui/react-accordion",
    totalCount: 4,
    totalModules: 11,
    imports: [
      { name: "Accordion", count: 4 },
      { name: "AccordionItem", count: 3 },
      { name: "AccordionTrigger", count: 2 },
      { name: "AccordionContent", count: 2 },
    ],
  },
  {
    name: "lucide-react",
    totalCount: 7,
    totalModules: 88,
    imports: [
      { name: "ChevronDown", count: 23 },
      { name: "ChevronRight", count: 18 },
      { name: "Search", count: 12 },
      { name: "X", count: 15 },
      { name: "Menu", count: 8 },
      { name: "Settings", count: 6 },
      { name: "User", count: 6 },
    ],
  },
];

interface PackageListViewProps {
  onSelectImport?: (packageName: string, importName: string) => void;
}

export function PackageListView({ onSelectImport }: PackageListViewProps) {
  const [sortBy, setSortBy] = useState<"name" | "count">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [filter, setFilter] = useState("");
  const [expandedPackages, setExpandedPackages] = useState<Set<string>>(
    new Set()
  );

  const togglePackage = (packageName: string) => {
    const newExpanded = new Set(expandedPackages);
    if (newExpanded.has(packageName)) {
      newExpanded.delete(packageName);
    } else {
      newExpanded.add(packageName);
    }
    setExpandedPackages(newExpanded);
  };

  const sortedAndFilteredPackages = mockPackages
    .map((pkg) => ({
      ...pkg,
      imports: pkg.imports
        .filter(
          (imp) =>
            pkg.name.toLowerCase().includes(filter.toLowerCase()) ||
            imp.name.toLowerCase().includes(filter.toLowerCase())
        )
        .sort((a, b) => {
          let comparison = 0;
          if (sortBy === "name") {
            comparison = a.name.localeCompare(b.name);
          } else {
            comparison = a.count - b.count;
          }
          return sortOrder === "asc" ? comparison : -comparison;
        }),
    }))
    .filter((pkg) => pkg.imports.length > 0);

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Sort By</span>
          <div className="flex gap-1 bg-muted rounded-lg p-0.5">
            <button
              onClick={() => setSortBy("name")}
              className={cn(
                "px-3 py-1 text-sm rounded-md transition-colors",
                sortBy === "name"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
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
                  : "text-muted-foreground hover:text-foreground"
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
            placeholder="Filter by package, number, or file"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="h-8"
          />
          <span className="text-xs text-muted-foreground">
            Click import name to view details
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2">
        {sortedAndFilteredPackages.map((pkg) => (
          <div key={pkg.name} className="border rounded-lg overflow-hidden">
            <button
              onClick={() => togglePackage(pkg.name)}
              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent transition-colors text-left"
            >
              {expandedPackages.has(pkg.name) ? (
                <ChevronDown className="size-4 text-muted-foreground shrink-0" />
              ) : (
                <ChevronRight className="size-4 text-muted-foreground shrink-0" />
              )}
              <Package className="size-4 text-muted-foreground shrink-0" />
              <span className="flex-1 text-sm">{pkg.name}</span>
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

            {expandedPackages.has(pkg.name) && (
              <div className="border-t bg-muted/30">
                <div className="divide-y">
                  {pkg.imports.map((imp) => (
                    <button
                      key={imp.name}
                      onClick={() => onSelectImport?.(pkg.name, imp.name)}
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
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
