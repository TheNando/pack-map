import { X, FileCode, Network } from "lucide-react";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { ModuleListView } from "./ModuleListView";
import { ComponentGraphView } from "./ComponentGraphView";

interface ImportDetailPanelProps {
  packageName: string;
  importName: string;
  onClose: () => void;
}

export function ImportDetailPanel({
  packageName,
  importName,
  onClose,
}: ImportDetailPanelProps) {
  return (
    <div className="h-full flex flex-col border-l bg-background">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2">
          <FileCode className="size-5 text-primary" />
          <div>
            <h3 className="font-semibold">
              {importName}
            </h3>
            <p className="text-xs text-muted-foreground">{packageName}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </div>

      <Tabs defaultValue="modules" className="flex-1 flex flex-col px-4 pt-4">
        <TabsList className="mb-4 self-start">
          <TabsTrigger value="modules">
            <FileCode className="size-4" />
            Modules
          </TabsTrigger>
          <TabsTrigger value="graph">
            <Network className="size-4" />
            Component Graph
          </TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-hidden pb-4">
          <TabsContent value="modules" className="h-full mt-0">
            <ModuleListView packageName={packageName} importName={importName} />
          </TabsContent>

          <TabsContent value="graph" className="h-full mt-0">
            <ComponentGraphView
              selectedPackage={packageName}
              selectedImport={importName}
            />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
