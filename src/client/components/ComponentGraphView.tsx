// import { useCallback } from "react";
// import ReactFlow, {
//   Background,
//   Controls,
//   ConnectionLineType,
//   MarkerType,
// } from "reactflow";
import { MarkerType } from "reactflow";
import type { Edge, Node } from "reactflow";
import "reactflow/dist/style.css";
import { Package } from "lucide-react";

interface GraphData {
  nodes: Node[];
  edges: Edge[];
}

const componentNodeStyle = {
  background: "color-mix(in oklab, var(--primary) 12%, transparent)",
  border: "1px solid var(--primary)",
  borderRadius: "8px",
  padding: "12px 16px",
  color: "var(--foreground)",
  fontSize: "13px",
  width: 200,
};

const packageNodeStyle = {
  background: "color-mix(in oklab, var(--destructive) 12%, transparent)",
  border: "2px solid var(--destructive)",
  borderRadius: "8px",
  padding: "12px 16px",
  color: "var(--foreground)",
  fontSize: "13px",
  fontWeight: 600,
  width: 200,
};

const componentEdgeStyle = { stroke: "var(--primary)" };
const packageEdgeStyle = { stroke: "var(--destructive)", strokeWidth: 2 };

const mockGraphData: Record<string, GraphData> = {
  "@mui/material": {
    nodes: [
      {
        id: "app",
        position: { x: 250, y: 0 },
        data: { label: "App" },
        style: componentNodeStyle,
      },
      {
        id: "datatable",
        position: { x: 50, y: 120 },
        data: { label: "DataTable" },
        style: componentNodeStyle,
      },
      {
        id: "tableheader",
        position: { x: 0, y: 240 },
        data: { label: "TableHeader" },
        style: componentNodeStyle,
      },
      {
        id: "tablebody",
        position: { x: 0, y: 360 },
        data: { label: "TableBody" },
        style: componentNodeStyle,
      },
      {
        id: "mui-package-1",
        position: { x: 0, y: 480 },
        data: { label: "@mui/material" },
        style: packageNodeStyle,
      },
      {
        id: "digraphsearchbar",
        position: { x: 300, y: 120 },
        data: { label: "DiGraphSearchBar" },
        style: componentNodeStyle,
      },
      {
        id: "searchinput",
        position: { x: 300, y: 240 },
        data: { label: "SearchInput" },
        style: componentNodeStyle,
      },
      {
        id: "mui-package-2",
        position: { x: 300, y: 360 },
        data: { label: "@mui/material" },
        style: packageNodeStyle,
      },
      {
        id: "sidebar",
        position: { x: 500, y: 120 },
        data: { label: "Sidebar" },
        style: componentNodeStyle,
      },
      {
        id: "mui-package-3",
        position: { x: 500, y: 240 },
        data: { label: "@mui/material" },
        style: packageNodeStyle,
      },
    ],
    edges: [
      {
        id: "app-datatable",
        source: "app",
        target: "datatable",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "app-digraphsearchbar",
        source: "app",
        target: "digraphsearchbar",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "app-sidebar",
        source: "app",
        target: "sidebar",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "datatable-tableheader",
        source: "datatable",
        target: "tableheader",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "datatable-tablebody",
        source: "datatable",
        target: "tablebody",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "tableheader-mui",
        source: "tableheader",
        target: "mui-package-1",
        label: "imports",
        type: "smoothstep",
        markerEnd: { type: MarkerType.ArrowClosed },
        style: packageEdgeStyle,
      },
      {
        id: "tablebody-mui",
        source: "tablebody",
        target: "mui-package-1",
        label: "imports",
        type: "smoothstep",
        markerEnd: { type: MarkerType.ArrowClosed },
        style: packageEdgeStyle,
      },
      {
        id: "digraphsearchbar-searchinput",
        source: "digraphsearchbar",
        target: "searchinput",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "searchinput-mui",
        source: "searchinput",
        target: "mui-package-2",
        label: "imports",
        type: "smoothstep",
        markerEnd: { type: MarkerType.ArrowClosed },
        style: packageEdgeStyle,
      },
      {
        id: "sidebar-mui",
        source: "sidebar",
        target: "mui-package-3",
        label: "imports",
        type: "smoothstep",
        markerEnd: { type: MarkerType.ArrowClosed },
        style: packageEdgeStyle,
      },
    ],
  },
  "@radix-ui/react-accordion": {
    nodes: [
      {
        id: "app",
        position: { x: 200, y: 0 },
        data: { label: "App" },
        style: componentNodeStyle,
      },
      {
        id: "accordion",
        position: { x: 50, y: 120 },
        data: { label: "Accordion (UI)" },
        style: componentNodeStyle,
      },
      {
        id: "radix-package-1",
        position: { x: 50, y: 240 },
        data: { label: "@radix-ui/react-accordion" },
        style: packageNodeStyle,
      },
      {
        id: "sidebar",
        position: { x: 350, y: 120 },
        data: { label: "Sidebar" },
        style: componentNodeStyle,
      },
      {
        id: "accordionitem",
        position: { x: 350, y: 240 },
        data: { label: "AccordionItem" },
        style: componentNodeStyle,
      },
      {
        id: "radix-package-2",
        position: { x: 350, y: 360 },
        data: { label: "@radix-ui/react-accordion" },
        style: packageNodeStyle,
      },
    ],
    edges: [
      {
        id: "app-accordion",
        source: "app",
        target: "accordion",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "accordion-radix",
        source: "accordion",
        target: "radix-package-1",
        label: "imports",
        type: "smoothstep",
        markerEnd: { type: MarkerType.ArrowClosed },
        style: packageEdgeStyle,
      },
      {
        id: "app-sidebar",
        source: "app",
        target: "sidebar",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "sidebar-accordionitem",
        source: "sidebar",
        target: "accordionitem",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "accordionitem-radix",
        source: "accordionitem",
        target: "radix-package-2",
        label: "imports",
        type: "smoothstep",
        markerEnd: { type: MarkerType.ArrowClosed },
        style: packageEdgeStyle,
      },
    ],
  },
  "lucide-react": {
    nodes: [
      {
        id: "app",
        position: { x: 250, y: 0 },
        data: { label: "App" },
        style: componentNodeStyle,
      },
      {
        id: "header",
        position: { x: 100, y: 120 },
        data: { label: "Header" },
        style: componentNodeStyle,
      },
      {
        id: "navigation",
        position: { x: 100, y: 240 },
        data: { label: "Navigation" },
        style: componentNodeStyle,
      },
      {
        id: "lucide-package-1",
        position: { x: 100, y: 360 },
        data: { label: "lucide-react" },
        style: packageNodeStyle,
      },
      {
        id: "button",
        position: { x: 300, y: 120 },
        data: { label: "Button (UI)" },
        style: componentNodeStyle,
      },
      {
        id: "lucide-package-2",
        position: { x: 300, y: 240 },
        data: { label: "lucide-react" },
        style: packageNodeStyle,
      },
      {
        id: "input",
        position: { x: 450, y: 120 },
        data: { label: "Input (UI)" },
        style: componentNodeStyle,
      },
      {
        id: "lucide-package-3",
        position: { x: 450, y: 240 },
        data: { label: "lucide-react" },
        style: packageNodeStyle,
      },
    ],
    edges: [
      {
        id: "app-header",
        source: "app",
        target: "header",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "app-button",
        source: "app",
        target: "button",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "app-input",
        source: "app",
        target: "input",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "header-navigation",
        source: "header",
        target: "navigation",
        label: "has child",
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: componentEdgeStyle,
      },
      {
        id: "navigation-lucide",
        source: "navigation",
        target: "lucide-package-1",
        label: "imports",
        type: "smoothstep",
        markerEnd: { type: MarkerType.ArrowClosed },
        style: packageEdgeStyle,
      },
      {
        id: "button-lucide",
        source: "button",
        target: "lucide-package-2",
        label: "imports",
        type: "smoothstep",
        markerEnd: { type: MarkerType.ArrowClosed },
        style: packageEdgeStyle,
      },
      {
        id: "input-lucide",
        source: "input",
        target: "lucide-package-3",
        label: "imports",
        type: "smoothstep",
        markerEnd: { type: MarkerType.ArrowClosed },
        style: packageEdgeStyle,
      },
    ],
  },
};

interface ComponentGraphViewProps {
  selectedPackage: string;
}

export function ComponentGraphView({
  selectedPackage,
}: ComponentGraphViewProps) {
  void selectedPackage;
  void mockGraphData;

  // const graphData = mockGraphData[selectedPackage];

  // const onInit = useCallback((instance: any) => {
  //   instance.fitView({ padding: 0.2 });
  // }, []);

  // if (!graphData) {
  //   return (
  //     <div className="flex items-center justify-center h-full text-muted-foreground">
  //       <div className="text-center space-y-2">
  //         <Package className="size-12 mx-auto opacity-20" />
  //         <p className="text-sm">Select a package from the list view</p>
  //       </div>
  //     </div>
  //   );
  // }

  // return (
  //   <div className="flex flex-col h-full">
  //     <div className="border-b pb-4 mb-4">
  //       <div className="flex gap-4 text-xs">
  //         <div className="flex items-center gap-2">
  //           <div className="w-3 h-3 rounded-sm bg-primary/10 border border-primary" />
  //           <span className="text-muted-foreground">Component</span>
  //         </div>
  //         <div className="flex items-center gap-2">
  //           <div className="w-3 h-3 rounded-sm bg-destructive/10 border-2 border-destructive" />
  //           <span className="text-muted-foreground">Package Import</span>
  //         </div>
  //       </div>
  //     </div>
  //
  //     <div className="flex-1 border rounded-lg overflow-hidden bg-muted/20">
  //       <ReactFlow
  //         nodes={graphData.nodes}
  //         edges={graphData.edges}
  //         onInit={onInit}
  //         connectionLineType={ConnectionLineType.SmoothStep}
  //         fitView
  //         attributionPosition="bottom-left"
  //       >
  //         <Background />
  //         <Controls />
  //       </ReactFlow>
  //     </div>
  //   </div>
  // );

  return (
    <div className="flex items-center justify-center h-full text-muted-foreground">
      <div className="text-center space-y-2">
        <Package className="size-12 mx-auto opacity-20" />
        <p className="text-sm">In development</p>
      </div>
    </div>
  );
}
