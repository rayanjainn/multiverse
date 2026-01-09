import {
  CheckCircle,
  Loader2,
  Terminal,
  FileCode2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Step, StepType } from "@/types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface StepItemProps {
  step: Step;
  selectedStep: number | null;
  onClick: (stepId: number) => void;
}

export function StepItem({ step, selectedStep, onClick }: StepItemProps) {
  if (step.type === StepType.Markup) {
    return (
      <div className="flex gap-3 py-4 first:pt-2 last:pb-2 group animate-in fade-in slide-in-from-left-2 duration-300">
        <div className="shrink-0 mt-1">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 shadow-sm">
            <Sparkles className="w-4 h-4 text-primary animate-pulse" />
          </div>
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary/70">
              Assistant
            </span>
            <div className="h-px flex-1 bg-gradient-to-r from-primary/10 to-transparent" />
          </div>
          <div className="text-sm text-foreground/90 leading-relaxed max-w-none">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ node, ...props }) => (
                  <h1
                    className="text-lg font-bold border-b-2 border-primary/20 pb-2 mb-6 mt-8 first:mt-0 text-foreground"
                    {...props}
                  />
                ),
                h2: ({ node, ...props }) => (
                  <h2
                    className="text-md font-bold bg-primary/5 -mx-3 px-3 py-2 rounded-lg mb-4 mt-8 flex items-center gap-2 border border-primary/10 text-primary shadow-sm"
                    {...props}
                  />
                ),
                h3: ({ node, ...props }) => (
                  <h3
                    className="text-sm font-bold text-foreground/80 mb-3 mt-6 uppercase tracking-wider"
                    {...props}
                  />
                ),
                p: ({ node, ...props }) => (
                  <p className="mb-4 last:mb-0 leading-relaxed" {...props} />
                ),
                ul: ({ node, ...props }) => (
                  <ul className="space-y-3 mb-6 last:mb-0" {...props} />
                ),
                ol: ({ node, ...props }) => (
                  <ol
                    className="space-y-3 mb-6 last:mb-0 list-decimal pl-4"
                    {...props}
                  />
                ),
                li: ({ node, children, ...props }) => (
                  <li className="flex gap-3 group/li mb-2 last:mb-0" {...props}>
                    <span className="text-primary/40 group-hover/li:text-primary transition-colors mt-1.5 shrink-0 text-[10px]">
                      ◆
                    </span>
                    <div className="flex-1 leading-relaxed text-foreground/80">
                      {children}
                    </div>
                  </li>
                ),
                strong: ({ node, ...props }) => (
                  <strong className="font-bold text-primary" {...props} />
                ),
                hr: () => <hr className="my-8 border-t-2 border-primary/5" />,
                code: ({ node, inline, ...props }: any) =>
                  inline ? (
                    <code
                      className="bg-primary/5 text-primary px-1.5 py-0.5 rounded font-mono text-[13px]"
                      {...props}
                    />
                  ) : (
                    <div className="my-6 rounded-xl overflow-hidden border border-primary/10 shadow-sm">
                      <pre
                        className="bg-[#0d0f14] p-4 font-mono text-[13px] text-gray-300 overflow-x-auto no-scrollbar"
                        {...props}
                      />
                    </div>
                  ),
              }}
            >
              {step.code}
            </ReactMarkdown>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-start gap-3 p-3 rounded-lg border bg-card transition-all cursor-pointer hover:bg-accent/30",
        selectedStep === step.id && "ring-1 ring-primary",
        step.status === "in-progress" &&
          "border-primary/50 bg-primary/5 shadow-sm"
      )}
      onClick={() => onClick(step.id)}
    >
      <div className="mt-1">
        {step.status === "completed" ? (
          <CheckCircle className="w-4 h-4 text-green-500" />
        ) : step.status === "in-progress" ? (
          <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
        ) : (
          <div className="w-4 h-4 rounded-full border-2 border-muted" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          {step.type === StepType.RunScript ? (
            <Terminal className="w-3.5 h-3.5 text-primary/80" />
          ) : step.type === StepType.EditFile ? (
            <FileCode2 className="w-3 h-3 text-primary/70" />
          ) : (
            <FileCode2 className="w-3 h-3 text-muted-foreground" />
          )}
          <span className="text-sm font-medium truncate">{step.title}</span>
        </div>
        {step.type === StepType.RunScript && step.code && (
          <div className="mt-2 px-3 py-2 rounded-md bg-[#0d0f14]/40 border border-primary/10 font-mono text-xs text-foreground/90 overflow-x-auto shadow-inner">
            <code className="whitespace-pre-wrap text-primary/90 flex items-start gap-2">
              <span className="text-muted-foreground/60 shrink-0">$</span>
              <span className="flex-1">{step.code.trim()}</span>
            </code>
          </div>
        )}
        {step.description && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
            {step.description}
          </p>
        )}
      </div>
    </div>
  );
}
