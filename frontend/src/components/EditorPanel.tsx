import { Eye, Code2 as CodeIcon } from "lucide-react";
import { ResizablePanel } from "./ui/resizable";
import { Button } from "./ui/button";
import Editor from "@monaco-editor/react";
import { PreviewFrame } from "./PreviewFrame";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/components/theme-provider";

interface EditorPanelProps {
  activeFile: string | null;
  getFileContent: (path: string) => string;
  showMode: "code" | "preview";
  setShowMode: (mode: "code" | "preview") => void;
  isMaximized: boolean;
  setIsMaximized: (value: boolean) => void;
  webcontainerInstance: any;
  filesReady: boolean;
  fileSystemTree: any;
}

export function EditorPanel({
  activeFile,
  getFileContent,
  showMode,
  setShowMode,
  isMaximized,
  setIsMaximized,
  webcontainerInstance,
  filesReady,
  fileSystemTree,
}: EditorPanelProps) {
  const { theme } = useTheme();
  const effectiveTheme =
    theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : theme;

  const editorTheme = effectiveTheme === "dark" ? "vs-dark" : "light";
  return (
    <ResizablePanel defaultSize={55} minSize={30}>
      <div className="flex h-full flex-col bg-background min-h-0">
        <div className="flex items-center justify-between px-4 h-12 border-b shrink-0">
          <div className="flex items-center gap-4">
            <div className="flex p-1 bg-muted/50 rounded-lg border border-border/50">
              <Button
                size="sm"
                variant={showMode === "code" ? "secondary" : "ghost"}
                className={cn(
                  "h-7 px-3 text-xs transition-all duration-200",
                  showMode === "code" && "shadow-sm font-semibold bg-background"
                )}
                onClick={() => setShowMode("code")}
              >
                <CodeIcon className="w-3.5 h-3.5 mr-1.5 text-primary" />
                Code
              </Button>
              <Button
                size="sm"
                variant={showMode === "preview" ? "secondary" : "ghost"}
                className={cn(
                  "h-7 px-3 text-xs transition-all duration-200",
                  showMode === "preview" &&
                    "shadow-sm font-semibold bg-background"
                )}
                onClick={() => setShowMode("preview")}
              >
                <Eye className="w-3.5 h-3.5 mr-1.5 text-primary" />
                Preview
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeFile && (
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground bg-accent/30 px-3 py-1 rounded-full border border-accent/50">
                <span className="w-2 h-2 rounded-full bg-primary/40" />
                {activeFile}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 relative">
          <div
            className={cn(
              "h-full w-full",
              showMode !== "code" && !isMaximized && "hidden"
            )}
          >
            <AnimatePresence mode="wait">
              {activeFile ? (
                <motion.div
                  key={activeFile}
                  initial={{ opacity: 0.8 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.8 }}
                  className="h-full w-full"
                >
                  <Editor
                    height="100%"
                    defaultLanguage="typescript"
                    theme={editorTheme}
                    value={activeFile ? getFileContent(activeFile) : ""}
                    options={{
                      readOnly: true,
                      minimap: { enabled: false },
                      fontSize: 14,
                      automaticLayout: true,
                    }}
                  />
                </motion.div>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  Select a file to view code
                </div>
              )}
            </AnimatePresence>
          </div>

          <div
            className={cn(
              "h-full w-full",
              showMode !== "preview" && !isMaximized && "hidden"
            )}
          >
            <PreviewFrame
              isMaximized={isMaximized}
              onToggleMaximize={() => setIsMaximized(!isMaximized)}
              webcontainerInstance={webcontainerInstance}
              filesReady={filesReady}
              fileSystemTree={fileSystemTree}
            />
          </div>
        </div>
      </div>
    </ResizablePanel>
  );
}
