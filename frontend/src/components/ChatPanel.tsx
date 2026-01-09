import { MessageSquare, Sparkles, Keyboard } from "lucide-react";
import { ResizablePanel } from "./ui/resizable";
import { Button } from "./ui/button";
import { StepItem } from "./StepItem";
import { Step } from "../types";

interface ChatPanelProps {
  prompt: string;
  steps: Step[];
  selectedStep: number | null;
  setSelectedStep: (id: number) => void;
  userInput: string;
  setUserInput: (value: string) => void;
  handleSendMessage: () => void;
  chatScrollRef: React.RefObject<HTMLDivElement | null>;
}

export function ChatPanel({
  prompt,
  steps,
  selectedStep,
  setSelectedStep,
  userInput,
  setUserInput,
  handleSendMessage,
  chatScrollRef,
}: ChatPanelProps) {
  return (
    <ResizablePanel defaultSize={25} minSize={15}>
      <div className="flex h-full flex-col bg-background min-h-0">
        <div className="flex items-center gap-2 px-4 h-12 border-b shrink-0">
          <MessageSquare className="w-4 h-4 text-muted-foreground" />
          <span className="font-semibold text-sm text-foreground/80">
            AI Chat
          </span>
        </div>

        <div
          ref={chatScrollRef}
          className="flex-1 overflow-auto px-6 py-4 space-y-8 no-scrollbar"
        >
          <div className="relative group overflow-hidden bg-primary/5 border border-primary/10 rounded-2xl p-4 flex items-center gap-3">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent animate-pulse" />
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-primary/20 shadow-inner">
              <Sparkles className="w-5 h-5 text-primary animate-pulse" />
            </div>
            <div className="relative flex-1">
              <p className="text-xs font-bold uppercase tracking-widest text-primary/60 mb-0.5">
                Analysis
              </p>
              <p className="text-sm font-medium text-foreground/80 italic">
                I'm architecting:{" "}
                <span className="text-primary not-italic font-semibold">
                  "{prompt}"
                </span>
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {steps
              .filter((step) => !step.hidden)
              .map((step, index) => (
                <StepItem
                  key={index}
                  step={step}
                  selectedStep={selectedStep}
                  onClick={setSelectedStep}
                />
              ))}
          </div>
        </div>

        <div className="p-3 border-t shrink-0">
          <div className="relative">
            <input
              className="w-full bg-background border rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="Ask follow-up..."
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            />
            <Button
              size="icon"
              variant="ghost"
              className="absolute right-1 top-1 h-7 w-7"
              onClick={handleSendMessage}
            >
              <Keyboard className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </ResizablePanel>
  );
}
