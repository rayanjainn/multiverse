import { Play, Settings } from "lucide-react";
import { Button } from "./ui/button";
import { ModeToggle } from "./mode-toggle";

interface WorkspaceHeaderProps {
  prompt: string;
}

export function WorkspaceHeader({ prompt }: WorkspaceHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4">
      <div className="flex items-center gap-4">
        <span className="font-bold text-xl tracking-tight text-primary">
          MULTIVERSE
        </span>
        <div className="h-4 w-px bg-border hidden sm:block" />
        <span className="text-sm text-muted-foreground truncate max-w-xl border px-3 py-1 rounded-full bg-accent/30 font-medium">
          {prompt}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <ModeToggle />
        <Button variant="outline" size="icon" className="h-9 w-9">
          <Play className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" className="h-9 w-9">
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
