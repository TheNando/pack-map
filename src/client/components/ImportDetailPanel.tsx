import { X, FileCode, Network } from "lucide-react";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { ModuleListView } from "./ModuleListView";
import { ComponentGraphView } from "./ComponentGraphView";
import type { ImportSourceType } from "../lib/types";

interface ImportDetailPanelProps {
  packageName: string;
  importName: string;
  sourceType: ImportSourceType;
  onClose: () => void;
}

export function ImportDetailPanel({
  packageName,
  importName,
  sourceType,
  onClose,
}: ImportDetailPanelProps) {
  return (
    <div className="h-full flex flex-col border-l bg-background">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2">
          <FileCode className="size-5 text-primary" />
          <div>
            <h3 className="font-semibold">{importName}</h3>
            <p className="text-xs text-muted-foreground flex items-center gap-2">
              <span>{packageName}</span>
              <span className="rounded-full border px-2 py-0.5 uppercase tracking-wide text-[10px]">
                {sourceType}
              </span>
            </p>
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
            <ModuleListView
              sourceType={sourceType}
              packageName={packageName}
              importName={importName}
            />
          </TabsContent>

          <TabsContent value="graph" className="h-full mt-0">
            <ComponentGraphView selectedPackage={packageName} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
