import { useState, useRef, useEffect } from "react";
import { StreamingParser } from "../streamingParser";
import { Step, StepType } from "../types";
import { BACKEND_URL } from "../config";
import { parseXml } from "@/stepParser";

export function useChatLogic(prompt: string) {
  const [steps, setSteps] = useState<Step[]>([]);
  const [userInput, setUserInput] = useState("");
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const [filesReady, setFilesReady] = useState(false);
  const nextStepId = useRef(1);
  const isInitializing = useRef(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // For setting active file from outside if needed, or we can handle it in the hook
  const [activeFile, setActiveFile] = useState<string | null>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [steps]);

  async function handleSendMessage() {
    if (!userInput.trim()) return;
    const message = userInput.trim();
    setUserInput("");

    const history = steps.map((s) => ({
      role: "assistant" as const,
      content: `Step: ${s.title}\n${s.code || ""}`,
    }));

    try {
      const response = await fetch(`${BACKEND_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...history, { role: "user", content: message }],
        }),
      });

      if (!response.body) return;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      const existingPaths = new Set(
        steps
          .filter(
            (s) =>
              (s.type === StepType.CreateFile ||
                s.type === StepType.EditFile) &&
              s.path
          )
          .map((s) => s.path!)
      );

      const parser = new StreamingParser(nextStepId.current, existingPaths, {
        onStepStarted: (step) => {
          setSteps((prev) => [...prev, step]);
          if (step.type !== StepType.Markup) {
            setSelectedStep(step.id);
            if (step.path) setActiveFile(step.path);
          }
        },
        onStepUpdate: (id, content) => {
          setSteps((prev) =>
            prev.map((s) =>
              s.id === id
                ? {
                    ...s,
                    code: (s.code || "") + content,
                  }
                : s
            )
          );
        },
        onStepCompleted: (id) => {
          setSteps((prev) =>
            prev.map((s) => (s.id === id ? { ...s, status: "completed" } : s))
          );
        },
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        parser.parse(chunk);
      }

      setSteps((prev) => {
        const maxId = prev.reduce((max, s) => Math.max(max, s.id || 0), 0);
        nextStepId.current = maxId + 1;
        sessionStorage.setItem(`steps-${prompt}`, JSON.stringify(prev));
        return prev;
      });
    } catch (err) {
      console.error("Streaming chat failed:", err);
    }
  }

  async function init() {
    if (isInitializing.current) return;
    isInitializing.current = true;

    try {
      const response = await fetch(`${BACKEND_URL}/template`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      const { prompts, uiPrompts } = await response.json();

      // Add template steps (files only, hidden from chat)
      const templateSteps = uiPrompts.flatMap((x: string) => parseXml(x));

      // Process template steps
      const offsetSteps = templateSteps.map((s: Step) => ({
        ...s,
        id: nextStepId.current++,
        hidden: true,
      }));
      setSteps(offsetSteps);

      // Persist immediately
      sessionStorage.setItem(`steps-${prompt}`, JSON.stringify(offsetSteps));

      const chatResponse = await fetch(`${BACKEND_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...prompts, prompt].map((message) => ({
            role: "user",
            content: message,
          })),
        }),
      });

      if (!chatResponse.body) return;
      const reader = chatResponse.body.getReader();
      const decoder = new TextDecoder();

      const existingPaths = new Set(
        steps
          .filter(
            (s) =>
              (s.type === StepType.CreateFile ||
                s.type === StepType.EditFile) &&
              s.path
          )
          .map((s) => s.path!)
      );

      const parser = new StreamingParser(nextStepId.current, existingPaths, {
        onStepStarted: (step) => {
          setSteps((prev) => [...prev, step]);
          if (step.type !== StepType.Markup) {
            setSelectedStep(step.id);
            if (step.path) setActiveFile(step.path);
          }
        },
        onStepUpdate: (id, content) => {
          setSteps((prev) =>
            prev.map((s) =>
              s.id === id
                ? {
                    ...s,
                    code: (s.code || "") + content,
                  }
                : s
            )
          );
        },
        onStepCompleted: (id) => {
          setSteps((prev) =>
            prev.map((s) => (s.id === id ? { ...s, status: "completed" } : s))
          );
        },
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        parser.parse(chunk);
      }

      setFilesReady(true);

      setSteps((prev) => {
        const maxId = prev.reduce((max, s) => Math.max(max, s.id || 0), 0);
        nextStepId.current = maxId + 1;
        sessionStorage.setItem(`steps-${prompt}`, JSON.stringify(prev));
        return prev;
      });
    } catch (err) {
      console.error("Workspace init failed:", err);
    } finally {
      isInitializing.current = false;
    }
  }

  useEffect(() => {
    let isMounted = true;

    async function runInit() {
      setSteps([]);
      setFilesReady(false);
      nextStepId.current = 1;

      const cachedSteps = sessionStorage.getItem(`steps-${prompt}`);
      if (cachedSteps) {
        const parsed = JSON.parse(cachedSteps);
        if (!isMounted) return;
        setSteps(parsed);
        const maxId = parsed.reduce(
          (max: number, s: Step) => Math.max(max, s.id || 0),
          0
        );
        nextStepId.current = maxId + 1;
        setFilesReady(true);
      } else {
        await init();
      }
    }

    runInit();

    return () => {
      isMounted = false;
    };
  }, [prompt]);

  return {
    steps,
    setSteps,
    userInput,
    setUserInput,
    selectedStep,
    setSelectedStep,
    filesReady,
    chatScrollRef,
    handleSendMessage,
    activeFile,
    setActiveFile,
  };
}
