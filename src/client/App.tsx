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
import { useTheme } from "next-themes";
import { PackageListView } from "./components/PackageListView";
import { ImportDetailPanel } from "./components/ImportDetailPanel";
import { ThemeProvider } from "./components/ThemeProvider";
import { Button } from "./components/ui/button";
import { cn } from "./components/ui/utils";
import type { ImportSourceType } from "./lib/types";
import {
  AnalyzeProvider,
  useAnalyzeResult,
  type LiveConnectionStatus,
} from "./lib/api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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

function AnalyzeStatusCard() {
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
    <div className="mb-4 space-y-2 rounded-xl border bg-muted/30 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn("size-2 shrink-0 rounded-full", connectionTone)}
          />
          <span className="truncate text-sm font-medium">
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

      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="truncate">{rootDirLabel}</span>
        <span>{moduleCount} modules</span>
      </div>

      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>Last updated {lastUpdatedLabel}</span>
        <span className="inline-flex items-center gap-1.5">
          <RefreshCw
            className={cn(
              "size-3.5",
              (isLoading || isFetching) && "animate-spin text-primary",
            )}
          />
          {isLoading ? "Scanning…" : isFetching ? "Refreshing…" : "Idle"}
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
  const { theme, setTheme } = useTheme();

  return (
    <div className="w-dvw h-dvh flex overflow-hidden bg-background">
      <div className="flex min-h-0 w-full max-w-md flex-col border-r p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Package className="size-6 text-primary" />
          </div>
          <h1 className="text-2xl font-semibold flex-1">Pack Map</h1>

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
              <DropdownMenuItem>
                <Settings />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Download />
                Export
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <AnalyzeStatusCard />

        <div className="flex-1 flex flex-col min-h-0">
          <PackageListView
            onSelectImport={(packageName, importName, sourceType) =>
              setSelectedImport({ packageName, importName, sourceType })
            }
          />
        </div>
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
    <ThemeProvider>
      <AnalyzeProvider>
        <AppContent />
      </AnalyzeProvider>
    </ThemeProvider>
  );
}
