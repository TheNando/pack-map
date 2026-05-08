import { useMemo, useState } from "react";
import {
  Package,
  Menu,
  Settings,
  Download,
  Moon,
  Sun,
  RefreshCw,
  Wifi,
  WifiOff,
} from "lucide-react";
import { PackageListView } from "./components/PackageListView";
import { ImportDetailPanel } from "./components/ImportDetailPanel";
import { ThemeProvider, useTheme } from "./components/ThemeProvider";
import { Button } from "./components/ui/button";
import { cn } from "./components/ui/utils";
import type { ImportSourceType, PackageImportSummary } from "./lib/types";
import {
  AnalyzeProvider,
  useAnalyzeResult,
  type LiveConnectionStatus,
} from "./lib/api";
import { SettingsProvider } from "./lib/settings";
import {
  buildImportMapCsv,
  buildPackageViewCsv,
  downloadCsvFile,
  hasImportMapData,
} from "./lib/export";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./components/ui/dropdown-menu";

function formatUpdatedAt(updatedAt?: string) {
  if (!updatedAt) {
    return "Waiting for first scan";
  }

  return new Date(updatedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function getConnectionLabel(
  status: LiveConnectionStatus,
  watchEnabled: boolean,
) {
  if (!watchEnabled) {
    return "Snapshot mode";
  }

  switch (status) {
    case "connected":
      return "Live updates connected";
    case "connecting":
      return "Connecting live updates";
    case "disconnected":
      return "Live updates disconnected";
    default:
      return "Live updates idle";
  }
}

function AnalyzeStatusBar() {
  const { data, isFetching, isLoading, liveConnectionStatus } =
    useAnalyzeResult();

  const watchEnabled = data?.result.meta.watchEnabled ?? false;
  const connectionLabel = getConnectionLabel(
    liveConnectionStatus,
    watchEnabled,
  );
  const lastUpdatedLabel = formatUpdatedAt(data?.result.meta.updatedAt);
  const rootDirLabel = data?.result.meta.rootDir ?? "Scanning current folder…";
  const moduleCount = data?.result.fileStructure.moduleCount ?? 0;
  const activityLabel = isLoading
    ? "Scanning…"
    : isFetching
      ? "Refreshing…"
      : "Idle";

  const connectionTone = useMemo(() => {
    if (!watchEnabled) {
      return "bg-muted-foreground/50";
    }

    switch (liveConnectionStatus) {
      case "connected":
        return "bg-chart-2";
      case "connecting":
        return "bg-chart-4";
      case "disconnected":
        return "bg-destructive";
      default:
        return "bg-muted-foreground/50";
    }
  }, [liveConnectionStatus, watchEnabled]);

  return (
    <div className="group relative z-20 shrink-0">
      {/* Status Pop-over */}
      <div className="bg-background pointer-events-none absolute inset-x-0 bottom-full translate-y-2 border-y opacity-0 transition-[opacity,transform] duration-150 ease-out group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
        <div className="grid gap-2 px-4 py-3 text-xs text-muted-foreground">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={cn("size-2 shrink-0 rounded-full", connectionTone)}
              />
              <span className="truncate text-sm font-medium text-foreground">
                {connectionLabel}
              </span>
            </div>

            {watchEnabled ? (
              liveConnectionStatus === "connected" ? (
                <Wifi className="size-4 shrink-0 text-chart-2" />
              ) : (
                <WifiOff className="size-4 shrink-0 text-muted-foreground" />
              )
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="truncate">{rootDirLabel}</span>
            <span className="shrink-0">{moduleCount} modules</span>
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="bg-accent/40 flex h-11 items-center justify-between gap-3 px-4 text-xs">
        <span className="truncate text-muted-foreground">
          Last updated {lastUpdatedLabel}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-foreground">
          <RefreshCw
            className={cn(
              "size-3.5",
              (isLoading || isFetching) && "animate-spin text-primary",
            )}
          />
          {activityLabel}
        </span>
      </div>
    </div>
  );
}

function AppContent() {
  const [selectedImport, setSelectedImport] = useState<{
    packageName: string;
    importName: string;
    sourceType: ImportSourceType;
  } | null>(null);
  const [visiblePackages, setVisiblePackages] = useState<
    PackageImportSummary[]
  >([]);
  const { data } = useAnalyzeResult();
  const { theme, setTheme } = useTheme();
  const analyzeResult = data?.result;
  const canExportAll = analyzeResult
    ? hasImportMapData(analyzeResult.imports)
    : false;
  const canExportCurrentView = visiblePackages.length > 0;
  const canExport = canExportAll || canExportCurrentView;

  const handleExportAll = () => {
    if (!analyzeResult || !canExportAll) {
      return;
    }

    downloadCsvFile(buildImportMapCsv(analyzeResult.imports), "import-map.csv");
  };

  const handleExportCurrentView = () => {
    if (!canExportCurrentView) {
      return;
    }

    downloadCsvFile(
      buildPackageViewCsv(visiblePackages),
      "import-map-current-view.csv",
    );
  };

  return (
    <div className="w-dvw h-dvh flex overflow-hidden bg-background">
      <div className="relative flex min-h-0 w-full max-w-md flex-col border-r overflow-hidden">
        <div className="flex min-h-0 flex-1 flex-col px-6 pt-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
              <Package className="size-6 text-primary" />
            </div>
            <h1 className="flex-1 text-2xl font-semibold">Pack Map</h1>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                >
                  {theme === "dark" ? <Sun /> : <Moon />}
                  {theme === "dark" ? "Light Mode" : "Dark Mode"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled>
                  <Settings />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger disabled={!canExport}>
                    <Download />
                    Export
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem
                      disabled={!canExportAll}
                      onClick={handleExportAll}
                    >
                      All loaded data
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={!canExportCurrentView}
                      onClick={handleExportCurrentView}
                    >
                      Current view
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            <PackageListView
              onVisiblePackagesChange={setVisiblePackages}
              onSelectImport={(packageName, importName, sourceType) =>
                setSelectedImport({ packageName, importName, sourceType })
              }
            />
          </div>
        </div>

        <AnalyzeStatusBar />
      </div>

      {selectedImport && (
        <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
          <ImportDetailPanel
            packageName={selectedImport.packageName}
            importName={selectedImport.importName}
            sourceType={selectedImport.sourceType}
            onClose={() => setSelectedImport(null)}
          />
        </div>
      )}

      {!selectedImport && (
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          <div className="text-center space-y-2">
            <Package className="size-16 mx-auto opacity-10" />
            <p className="text-sm">Select an import to view details</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <ThemeProvider>
        <AnalyzeProvider>
          <AppContent />
        </AnalyzeProvider>
      </ThemeProvider>
    </SettingsProvider>
  );
}
