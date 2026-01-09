import { useState } from "react";
import { FileCode2, Folder, ChevronRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Step, StepType } from "@/types";

export interface FileItem {
  name: string;
  type: "file" | "folder";
  path: string;
  children?: FileItem[];
  content?: string;
}

export function buildFileTree(steps: Step[]): FileItem[] {
  const root: FileItem[] = [];

  // Create a map to track the latest content for each file path
  const fileContentMap = new Map<string, string>();

  // Process all file steps and keep only the latest content for each path
  steps
    .filter(
      (step) =>
        (step.type === StepType.CreateFile ||
          step.type === StepType.EditFile) &&
        step.path
    )
    .sort((a, b) => (a.id || 0) - (b.id || 0)) // Sort by ID ascending
    .forEach((step) => {
      if (step.path) {
        fileContentMap.set(step.path, step.code || "");
      }
    });

  // Build tree from the latest file contents
  fileContentMap.forEach((content, path) => {
    const parts = path.split("/");
    let currentLevel = root;

    parts.forEach((part, index) => {
      const isLast = index === parts.length - 1;
      const currentPath = parts.slice(0, index + 1).join("/");
      let existing = currentLevel.find((item) => item.name === part);

      if (!existing) {
        existing = {
          name: part,
          type: isLast ? "file" : "folder",
          path: currentPath,
          children: isLast ? undefined : [],
          content: isLast ? content : undefined,
        };
        currentLevel.push(existing);
      } else {
        // Update content if this is a file (last part)
        if (isLast) {
          existing.content = content;
        }
      }

      if (!isLast && existing.children) {
        currentLevel = existing.children;
      }
    });
  });

  const sortItems = (items: FileItem[]) => {
    return items.sort((a, b) => {
      if (a.type === b.type) {
        return a.name.localeCompare(b.name);
      }
      return a.type === "folder" ? -1 : 1;
    });
  };

  const finalizeTree = (items: FileItem[]) => {
    const sorted = sortItems(items);
    sorted.forEach((item) => {
      if (item.children) {
        item.children = finalizeTree(item.children);
      }
    });
    return sorted;
  };

  return finalizeTree(root);
}

interface FileTreeProps {
  files: FileItem[];
  level?: number;
  activeFile: string | null;
  setActiveFile: (file: string) => void;
}

export const FileExplorer = ({
  files,
  level = 0,
  activeFile,
  setActiveFile,
}: FileTreeProps) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggleFolder = (path: string) => {
    setExpanded((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  return (
    <div className="select-none">
      {files.map((file, index) => {
        const isExpanded = expanded[file.path];

        return (
          <div key={index}>
            <div
              className={cn(
                "flex items-center gap-1.5 px-2 py-1 text-sm cursor-pointer rounded transition-colors hover:bg-accent/50 group",
                activeFile === file.path &&
                  "bg-accent/50 text-accent-foreground"
              )}
              style={{ paddingLeft: `${level * 16 + 8}px` }}
              onClick={() => {
                if (file.type === "folder") {
                  toggleFolder(file.path);
                } else {
                  setActiveFile(file.path);
                }
              }}
            >
              <div className="w-4 h-4 flex items-center justify-center shrink-0">
                {file.type === "folder" && (
                  <div className="text-muted-foreground group-hover:text-foreground">
                    {isExpanded ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRight className="w-3 h-3" />
                    )}
                  </div>
                )}
              </div>

              {file.type === "folder" ? (
                <Folder className="w-4 h-4 text-blue-400/80 shrink-0" />
              ) : (
                <FileCode2 className="w-4 h-4 text-blue-400/80 shrink-0" />
              )}
              <span className="truncate">{file.name}</span>
            </div>

            {file.type === "folder" && isExpanded && file.children && (
              <FileExplorer
                files={file.children}
                level={level + 1}
                activeFile={activeFile}
                setActiveFile={setActiveFile}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};
