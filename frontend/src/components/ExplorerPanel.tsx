import { Folder } from "lucide-react";
import { ResizablePanel } from "./ui/resizable";
import { FileExplorer, FileItem } from "./FileExplorer";

interface ExplorerPanelProps {
  fileTree: FileItem[];
  activeFile: string | null;
  setActiveFile: (path: string) => void;
}

export function ExplorerPanel({
  fileTree,
  activeFile,
  setActiveFile,
}: ExplorerPanelProps) {
  return (
    <ResizablePanel defaultSize={20} minSize={10} className="hidden md:block">
      <div className="flex h-full flex-col bg-background min-h-0">
        <div className="flex items-center gap-2 px-4 h-12 border-b shrink-0">
          <Folder className="w-4 h-4 text-muted-foreground" />
          <span className="font-semibold text-sm text-foreground/80">
            Explorer
          </span>
        </div>
        <div className="flex-1 overflow-auto no-scrollbar">
          <FileExplorer
            files={fileTree}
            activeFile={activeFile}
            setActiveFile={setActiveFile}
          />
        </div>
      </div>
    </ResizablePanel>
  );
}
