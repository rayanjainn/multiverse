import {
  Maximize2,
  Play,
  X,
  RotateCcw,
  Terminal as TerminalIcon,
  ChevronDown,
  ChevronUp,
  Loader2,
  ArrowDown,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/theme-provider";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";

interface PreviewFrameProps {
  isMaximized: boolean;
  onToggleMaximize: () => void;
  webcontainerInstance?: any;
  filesReady: boolean;
  fileSystemTree: any;
}

export function PreviewFrame({
  isMaximized,
  onToggleMaximize,
  webcontainerInstance,
  filesReady,
  fileSystemTree,
}: PreviewFrameProps) {
  const { theme } = useTheme();
  const [url, setUrl] = useState<string>("");
  const [showTerminal, setShowTerminal] = useState(false);
  const [bootStatus, setBootStatus] = useState<
    "idle" | "mounting" | "installing" | "starting" | "ready"
  >("idle");
  const [isScrolledUp, setIsScrolledUp] = useState(false);
  const isBooting = useRef(false);
  const bootedTree = useRef<string | null>(null);

  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalInstance = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  // Initialize Terminal
  useEffect(() => {
    if (!terminalRef.current || !showTerminal) return;

    // Dispose old instance if exists
    if (terminalInstance.current) {
      terminalInstance.current.dispose();
    }

    const isDark =
      theme === "dark" ||
      (theme === "system" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);

    const term = new Terminal({
      cursorBlink: true,
      fontSize: 12,
      fontFamily: "'Fira Code', monospace",
      theme: {
        background: isDark ? "#0a0a0a" : "#ffffff",
        foreground: isDark ? "#d4d4d4" : "#1a1a1a",
        cursor: isDark ? "#ffffff" : "#000000",
        selectionBackground: isDark ? "#333333" : "#add6ff",
        magenta: "#ff00ff",
        cyan: "#00ffff",
        yellow: "#ffff00",
        green: "#00ff00",
        red: "#ff0000",
        blue: "#0000ff",
      },
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);

    // Slight delay to ensure parent has dimensions
    setTimeout(() => fitAddon.fit(), 50);

    terminalInstance.current = term;
    fitAddonRef.current = fitAddon;

    term.writeln("\x1b[1;36m~ \x1b[1;32m$\x1b[0m Terminal ready.");

    const scrollHandler = term.onScroll(() => {
      const atBottom =
        term.buffer.active.viewportY === term.buffer.active.baseY;
      setIsScrolledUp(!atBottom);
    });

    return () => {
      scrollHandler.dispose();
      term.dispose();
      terminalInstance.current = null;
    };
  }, [theme, showTerminal, isMaximized]);

  // Handle Resize
  useEffect(() => {
    if (showTerminal && fitAddonRef.current) {
      setTimeout(() => fitAddonRef.current?.fit(), 100);
    }
  }, [showTerminal, isMaximized]);

  const addLog = (data: string) => {
    if (terminalInstance.current) {
      // Clean data for terminal (handle newlines correctly)
      terminalInstance.current.write(data);
    }
  };

  async function installDependencies() {
    setBootStatus("installing");
    addLog("\r\n\x1b[1;34m>\x1b[0m Initializing environment...\r\n");
    addLog("\x1b[1;34m>\x1b[0m Running \x1b[1;33mnpm install\x1b[0m...\r\n");

    const installProcess = await webcontainerInstance.spawn("npm", [
      "install",
      "--ignore-scripts",
      "--network-concurrency=1",
      "--fetch-timeout=60000",
      "--no-audit",
      "--no-fund",
      "--registry=https://registry.npmjs.org/",
    ]);

    installProcess.output.pipeTo(
      new WritableStream({
        write(data) {
          addLog(data);
          if (import.meta.env.VITE_APP_ENV === "development") {
            console.log(data);
          }
        },
      })
    );

    const exitCode = await installProcess.exit;
    if (exitCode !== 0) {
      addLog(
        "\r\n\x1b[1;31m[ERROR]\x1b[0m Dependency installation failed.\r\n"
      );
      throw new Error(`npm install failed with exit code ${exitCode}`);
    }
    addLog("\r\n\x1b[1;32m[SUCCESS]\x1b[0m Dependencies installed.\r\n");
  }

  async function startDevServer() {
    setBootStatus("starting");
    addLog("\x1b[1;34m>\x1b[0m Starting development server...\r\n");

    const devProcess = await webcontainerInstance.spawn("npm", ["run", "dev"]);

    devProcess.output.pipeTo(
      new WritableStream({
        write(data) {
          addLog(data);
          if (import.meta.env.VITE_APP_ENV === "development") {
            console.log(data);
          }
        },
      })
    );

    webcontainerInstance.on("server-ready", (_port: number, url: string) => {
      addLog(
        `\r\n\x1b[1;32m[READY]\x1b[0m Server running at \x1b[1;36m${url}\x1b[0m\r\n`
      );
      setUrl(url);
      setBootStatus("ready");
    });
  }

  async function runWeb() {
    if (
      !webcontainerInstance ||
      !filesReady ||
      !fileSystemTree ||
      isBooting.current
    )
      return;

    const currentTreeStr = JSON.stringify(fileSystemTree);
    if (bootedTree.current === currentTreeStr) {
      return;
    }

    isBooting.current = true;
    setBootStatus("mounting");
    addLog("\x1b[1;34m>\x1b[0m Preparing workspace...\r\n");
    addLog("\x1b[1;34m>\x1b[0m Mounting file system tree...\r\n");

    try {
      await webcontainerInstance.mount(fileSystemTree);
      addLog("\x1b[1;32m[OK]\x1b[0m File system mounted.\r\n");
    } catch (err) {
      addLog(`\r\n\x1b[1;31m[ERROR]\x1b[0m Mount failed: ${err}\r\n`);
      isBooting.current = false;
      return;
    }

    try {
      await installDependencies();
      await startDevServer();
      bootedTree.current = currentTreeStr;
    } catch (err) {
      console.error("PreviewFrame: Boot failed", err);
    } finally {
      isBooting.current = false;
    }
  }

  useEffect(() => {
    runWeb();
  }, [webcontainerInstance, filesReady, fileSystemTree]);

  const LoadingState = () => (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm z-20">
      <div className="flex flex-col items-center gap-6 p-8 max-w-md w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="relative">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[10px] font-bold text-primary italic uppercase tracking-tighter">
              M
            </span>
          </div>
        </div>
        <div className="space-y-3 w-full">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-muted-foreground uppercase tracking-widest">
              Initializing...
            </span>
            <span className="text-primary italic">{bootStatus}</span>
          </div>
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden border">
            <div
              className="h-full bg-primary transition-all duration-700 ease-out shadow-[0_0_8px_rgba(var(--primary),0.5)]"
              style={{
                width:
                  bootStatus === "mounting"
                    ? "20%"
                    : bootStatus === "installing"
                    ? "60%"
                    : bootStatus === "starting"
                    ? "90%"
                    : "5%",
              }}
            />
          </div>
        </div>
        <p className="text-[10px] text-muted-foreground font-mono opacity-50">
          Check the logs for detailed progress
        </p>
      </div>
    </div>
  );

  if (isMaximized) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col bg-background animate-in fade-in zoom-in duration-300">
        <div className="flex h-12 items-center justify-between border-b px-4 bg-background shrink-0">
          <div className="flex items-center gap-2">
            <Play className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">Full Preview</span>
            {url && (
              <span className="text-xs text-muted-foreground truncate max-w-md bg-accent/30 px-3 py-1 rounded-full border ml-2">
                {url}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-2 hover:bg-accent/50"
              onClick={() => {
                bootedTree.current = null;
                runWeb();
              }}
              disabled={isBooting.current}
            >
              <RotateCcw
                className={cn(
                  "h-3.5 w-3.5",
                  isBooting.current && "animate-spin"
                )}
              />
              Rebuild
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleMaximize}
              className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
        <div className="flex-1 bg-background relative overflow-hidden flex flex-col">
          <div className="flex-1 relative">
            {!url && <LoadingState />}
            {url && (
              <iframe
                src={url}
                className="h-full w-full border-none bg-white"
                title="Web Preview"
              ></iframe>
            )}
          </div>

          {/* Integrated Terminal for Full Screen */}
          <div
            className={cn(
              "border-t border-border bg-background transition-all duration-300 ease-in-out shrink-0 relative",
              showTerminal ? "h-64" : "h-10"
            )}
          >
            <div
              className="h-10 flex items-center justify-between px-4 cursor-pointer hover:bg-accent/30 border-b border-border"
              onClick={() => setShowTerminal(!showTerminal)}
            >
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-muted-foreground font-mono">
                <TerminalIcon className="w-3.5 h-3.5" />
                <span>Runtime Terminal</span>
                <span className="opacity-50 ml-2 italic">({bootStatus})</span>
              </div>
              <Button variant="ghost" size="icon" className="h-6 w-6">
                {showTerminal ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronUp className="h-4 w-4" />
                )}
              </Button>
            </div>
            {showTerminal && isScrolledUp && (
              <Button
                size="sm"
                className="absolute bottom-6 right-6 z-50 rounded-full shadow-lg gap-2 animate-in fade-in slide-in-from-bottom-2"
                onClick={() => terminalInstance.current?.scrollToBottom()}
              >
                <ArrowDown className="w-4 h-4" />
                Latest Logs
              </Button>
            )}
            <div
              ref={terminalRef}
              className={cn(
                "h-[calc(100%-2.5rem)] w-full overflow-hidden bg-background p-2",
                !showTerminal && "hidden"
              )}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full relative group bg-background rounded-lg border border-border overflow-hidden shadow-sm flex flex-col">
      <div className="flex-1 relative overflow-hidden">
        {!url && <LoadingState />}
        {url && (
          <div className="h-full w-full bg-white relative group/iframe">
            <iframe
              src={url}
              className="h-full w-full border-none"
              title="Web Preview"
            ></iframe>
          </div>
        )}

        {/* Inline Floating Toggle */}
        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-all z-20 scale-90 group-hover:scale-100">
          <Button
            variant="secondary"
            size="icon"
            className="h-9 w-9 bg-background/95 backdrop-blur-sm border shadow-xl hover:bg-background transition-all"
            onClick={onToggleMaximize}
          >
            <Maximize2 className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Inline Terminal (Narrower) */}
      <div
        className={cn(
          "border-t border-border bg-background transition-all duration-300 z-10 shrink-0 relative",
          showTerminal ? "h-40" : "h-8"
        )}
      >
        <button
          className="h-8 w-full flex items-center justify-between px-3 text-[10px] font-mono text-muted-foreground hover:bg-accent/30 transition-colors"
          onClick={() => setShowTerminal(!showTerminal)}
        >
          <div className="flex items-center gap-2 uppercase tracking-widest font-bold font-mono">
            <TerminalIcon className="w-3 h-3" />
            <span>Terminal</span>
            <span className="opacity-40 italic">{bootStatus}</span>
          </div>
          {showTerminal ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronUp className="h-3 w-3" />
          )}
        </button>
        {showTerminal && isScrolledUp && (
          <Button
            size="sm"
            variant="secondary"
            className="absolute bottom-4 right-4 z-50 rounded-full shadow-lg animate-in fade-in slide-in-from-bottom-1 scale-90 text-[10px] h-7 px-2"
            onClick={() => terminalInstance.current?.scrollToBottom()}
          >
            <ArrowDown className="w-3 h-3 mr-1" />
            Latest
          </Button>
        )}
        <div
          ref={terminalRef}
          className={cn(
            "h-[calc(100%-2rem)] w-full overflow-hidden bg-background p-1",
            !showTerminal && "hidden"
          )}
        />
      </div>
    </div>
  );
}
