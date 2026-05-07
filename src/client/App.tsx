import { useState } from "react";
import { Package, Menu, Settings, Download, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { PackageListView } from "./components/PackageListView";
import { ImportDetailPanel } from "./components/ImportDetailPanel";
import { ThemeProvider } from "./components/ThemeProvider";
import { Button } from "./components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./components/ui/dropdown-menu";

function AppContent() {
  const [selectedImport, setSelectedImport] = useState<{
    packageName: string;
    importName: string;
  } | null>(null);
  const { theme, setTheme } = useTheme();

  return (
    <div className="size-full flex bg-background">
      <div className="w-full max-w-md flex flex-col p-6 border-r">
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

        <div className="flex-1 overflow-hidden">
          <PackageListView
            onSelectImport={(packageName, importName) =>
              setSelectedImport({ packageName, importName })
            }
          />
        </div>
      </div>

      {selectedImport && (
        <div className="flex-1">
          <ImportDetailPanel
            packageName={selectedImport.packageName}
            importName={selectedImport.importName}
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
      <AppContent />
    </ThemeProvider>
  );
}
