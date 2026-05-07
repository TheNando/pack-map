import { FileCode, Folder, FolderOpen, ChevronRight, ChevronDown } from "lucide-react";
import { Input } from "./ui/input";
import { useState } from "react";
import { cn } from "./ui/utils";

interface Module {
  path: string;
  folder: string;
  fileName: string;
}

const mockModules: Record<string, Record<string, Module[]>> = {
  "@mui/material": {
    Alert: [
      {
        path: "src/app/components/notifications/AlertBanner.tsx",
        folder: "src/app/components/notifications",
        fileName: "AlertBanner.tsx",
      },
      {
        path: "src/app/components/notifications/ErrorAlert.tsx",
        folder: "src/app/components/notifications",
        fileName: "ErrorAlert.tsx",
      },
      {
        path: "src/app/components/notifications/SuccessAlert.tsx",
        folder: "src/app/components/notifications",
        fileName: "SuccessAlert.tsx",
      },
      {
        path: "src/app/features/auth/LoginAlert.tsx",
        folder: "src/app/features/auth",
        fileName: "LoginAlert.tsx",
      },
    ],
    Dialog: [
      {
        path: "src/app/components/modals/ConfirmDialog.tsx",
        folder: "src/app/components/modals",
        fileName: "ConfirmDialog.tsx",
      },
      {
        path: "src/app/components/modals/SettingsDialog.tsx",
        folder: "src/app/components/modals",
        fileName: "SettingsDialog.tsx",
      },
      {
        path: "src/app/features/user/ProfileDialog.tsx",
        folder: "src/app/features/user",
        fileName: "ProfileDialog.tsx",
      },
    ],
    Button: [
      {
        path: "src/app/components/ui/PrimaryButton.tsx",
        folder: "src/app/components/ui",
        fileName: "PrimaryButton.tsx",
      },
      {
        path: "src/app/components/ui/SecondaryButton.tsx",
        folder: "src/app/components/ui",
        fileName: "SecondaryButton.tsx",
      },
      {
        path: "src/app/components/layout/Header.tsx",
        folder: "src/app/components/layout",
        fileName: "Header.tsx",
      },
      {
        path: "src/app/components/layout/Footer.tsx",
        folder: "src/app/components/layout",
        fileName: "Footer.tsx",
      },
    ],
  },
  "@radix-ui/react-accordion": {
    Accordion: [
      {
        path: "src/app/components/ui/accordion.tsx",
        folder: "src/app/components/ui",
        fileName: "accordion.tsx",
      },
      {
        path: "src/app/features/faq/FAQSection.tsx",
        folder: "src/app/features/faq",
        fileName: "FAQSection.tsx",
      },
    ],
  },
  "lucide-react": {
    ChevronDown: [
      {
        path: "src/app/components/ui/dropdown.tsx",
        folder: "src/app/components/ui",
        fileName: "dropdown.tsx",
      },
      {
        path: "src/app/components/ui/select.tsx",
        folder: "src/app/components/ui",
        fileName: "select.tsx",
      },
      {
        path: "src/app/components/navigation/Menu.tsx",
        folder: "src/app/components/navigation",
        fileName: "Menu.tsx",
      },
    ],
  },
};

interface TreeNode {
  name: string;
  type: "file" | "folder";
  path: string;
  children?: TreeNode[];
}

function buildFileTree(modules: Module[]): TreeNode {
  const root: TreeNode = { name: "src", type: "folder", path: "src", children: [] };

  modules.forEach((module) => {
    const parts = module.path.split("/");
    let currentNode = root;

    for (let i = 1; i < parts.length; i++) {
      const part = parts[i];
      const isFile = i === parts.length - 1;
      const path = parts.slice(0, i + 1).join("/");

      if (!currentNode.children) {
        currentNode.children = [];
      }

      let existingNode = currentNode.children.find((child) => child.name === part);

      if (!existingNode) {
        existingNode = {
          name: part,
          type: isFile ? "file" : "folder",
          path,
          children: isFile ? undefined : [],
        };
        currentNode.children.push(existingNode);
      }

      currentNode = existingNode;
    }
  });

  return root;
}

interface TreeNodeComponentProps {
  node: TreeNode;
  level: number;
}

function TreeNodeComponent({ node, level }: TreeNodeComponentProps) {
  const [isExpanded, setIsExpanded] = useState(level < 2);

  if (node.type === "file") {
    return (
      <div
        className="flex items-center gap-2 px-3 py-1.5 hover:bg-accent/50 transition-colors cursor-pointer group"
        style={{ paddingLeft: `${level * 12 + 12}px` }}
      >
        <FileCode className="size-4 text-primary shrink-0" />
        <span className="text-sm group-hover:text-primary">{node.name}</span>
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-accent/50 transition-colors text-left"
        style={{ paddingLeft: `${level * 12 + 12}px` }}
      >
        {isExpanded ? (
          <ChevronDown className="size-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronRight className="size-4 text-muted-foreground shrink-0" />
        )}
        {isExpanded ? (
          <FolderOpen className="size-4 text-muted-foreground shrink-0" />
        ) : (
          <Folder className="size-4 text-muted-foreground shrink-0" />
        )}
        <span className="text-sm font-medium">{node.name}</span>
      </button>
      {isExpanded && node.children && (
        <div>
          {node.children.map((child, idx) => (
            <TreeNodeComponent key={idx} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

interface ModuleListViewProps {
  packageName: string;
  importName: string;
}

export function ModuleListView({ packageName, importName }: ModuleListViewProps) {
  const [filter, setFilter] = useState("");

  const modules = mockModules[packageName]?.[importName] || [];
  const filteredModules = modules.filter((module) =>
    module.path.toLowerCase().includes(filter.toLowerCase())
  );

  const fileTree = buildFileTree(filteredModules);

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">
            {filteredModules.length} module{filteredModules.length !== 1 ? "s" : ""}
          </span>
        </div>
        <Input
          placeholder="Filter modules..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-8"
        />
      </div>

      <div className="flex-1 overflow-y-auto border rounded-lg bg-muted/20">
        {fileTree.children && fileTree.children.length > 0 ? (
          <div className="py-2">
            {fileTree.children.map((child, idx) => (
              <TreeNodeComponent key={idx} node={child} level={0} />
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
            No modules found
          </div>
        )}
      </div>
    </div>
  );
}
