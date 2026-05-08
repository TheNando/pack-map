import {
  FileCode,
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { Input } from "./ui/input";
import { useMemo, useState } from "react";
import { useAnalyzeResult } from "../lib/api";
import type { ImportSourceType, ModuleReference } from "../lib/types";

interface TreeNode {
  name: string;
  type: "file" | "folder";
  path: string;
  children?: TreeNode[];
}

function buildFileTree(modules: ModuleReference[]): TreeNode {
  const root: TreeNode = { name: ".", type: "folder", path: "", children: [] };

  modules.forEach((module) => {
    const parts = module.path.split("/").filter(Boolean);
    let currentNode = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]!;
      const isFile = i === parts.length - 1;
      const path = parts.slice(0, i + 1).join("/");

      if (!currentNode.children) {
        currentNode.children = [];
      }

      let existingNode =
        currentNode.children.find((child) => child.name === part) ?? null;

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
  rootDir: string;
}

function TreeNodeComponent({ node, level, rootDir }: TreeNodeComponentProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  if (node.type === "file") {
    const fileHref = `vscode://file/${rootDir}/${node.path}`;

    return (
      <a
        href={fileHref}
        title="Click to open in VS Code"
        className="flex items-center gap-2 px-3 py-1.5 hover:bg-accent/50 transition-colors cursor-pointer group"
        style={{ paddingLeft: `${level * 12 + 12}px` }}
      >
        <span aria-hidden="true" className="size-1 shrink-0" />
        <FileCode className="size-4 text-primary shrink-0" />
        <span className="text-sm group-hover:text-primary group-hover:underline">
          {node.name}
        </span>
      </a>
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
            <TreeNodeComponent
              key={idx}
              node={child}
              level={level + 1}
              rootDir={rootDir}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ModuleListViewProps {
  sourceType: ImportSourceType;
  packageName: string;
  importName: string;
}

export function ModuleListView({
  sourceType,
  packageName,
  importName,
}: ModuleListViewProps) {
  const { data, isLoading, error } = useAnalyzeResult();
  const [filter, setFilter] = useState("");
  const rootDir = data?.result.meta.rootDir ?? "";

  const modules =
    data?.result.imports[sourceType][packageName]?.[importName] || [];
  const filteredModules = useMemo(
    () =>
      modules.filter((module) =>
        module.path.toLowerCase().includes(filter.toLowerCase()),
      ),
    [filter, modules],
  );

  const fileTree = buildFileTree(filteredModules);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex shrink-0 flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">
            {filteredModules.length} module
            {filteredModules.length !== 1 ? "s" : ""}
          </span>
        </div>
        <Input
          placeholder="Filter modules..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-8"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border bg-muted/20">
        {isLoading ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
            Loading modules...
          </div>
        ) : null}

        {error ? (
          <div className="flex items-center justify-center h-32 text-destructive text-sm px-4 text-center">
            {error instanceof Error
              ? error.message
              : "Failed to load module details."}
          </div>
        ) : null}

        {!isLoading &&
        !error &&
        fileTree.children &&
        fileTree.children.length > 0 ? (
          <div className="py-2">
            {fileTree.children.map((child, idx) => (
              <TreeNodeComponent
                key={idx}
                node={child}
                level={0}
                rootDir={rootDir}
              />
            ))}
          </div>
        ) : null}

        {!isLoading &&
        !error &&
        (!fileTree.children || fileTree.children.length === 0) ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
            No modules found
          </div>
        ) : null}
      </div>
    </div>
  );
}
