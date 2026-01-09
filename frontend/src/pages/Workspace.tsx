import { useState } from "react";
import { useLocation } from "react-router-dom";
import {
  ResizablePanelGroup,
  ResizableHandle,
} from "@/components/ui/resizable";
import { useWebContainer } from "@/hooks/useWebContainer";
import { useChatLogic } from "@/hooks/useChatLogic";
import { useFileSystem } from "@/hooks/useFileSystem";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";
import { ChatPanel } from "@/components/ChatPanel";
import { ExplorerPanel } from "@/components/ExplorerPanel";
import { EditorPanel } from "@/components/EditorPanel";

export default function Workspace() {
  const location = useLocation();
  const prompt = location.state?.prompt || "No prompt provided";

  // State managed by hooks
  const {
    steps,
    userInput,
    setUserInput,
    selectedStep,
    setSelectedStep,
    filesReady,
    chatScrollRef,
    handleSendMessage,
    activeFile,
    setActiveFile,
  } = useChatLogic(prompt);

  const { fileTree, fileSystemTree, getFileContent } = useFileSystem(
    steps,
    filesReady
  );

  // Layout specific state
  const [showMode, setShowMode] = useState<"code" | "preview">("code");
  const [isMaximized, setIsMaximized] = useState(false);

  const { webcontainerInstance } = useWebContainer();

  return (
    <div className="flex h-screen w-full flex-col bg-background text-foreground overflow-hidden">
      <WorkspaceHeader prompt={prompt} />

      <ResizablePanelGroup
        orientation="horizontal"
        className="flex-1 w-full relative min-h-0"
      >
        <ChatPanel
          prompt={prompt}
          steps={steps}
          selectedStep={selectedStep}
          setSelectedStep={setSelectedStep}
          userInput={userInput}
          setUserInput={setUserInput}
          handleSendMessage={handleSendMessage}
          chatScrollRef={chatScrollRef}
        />

        <ResizableHandle className="bg-border" />

        <ExplorerPanel
          fileTree={fileTree}
          activeFile={activeFile}
          setActiveFile={setActiveFile}
        />

        <ResizableHandle className="bg-border hidden md:flex" />

        <EditorPanel
          activeFile={activeFile}
          getFileContent={getFileContent}
          showMode={showMode}
          setShowMode={setShowMode}
          isMaximized={isMaximized}
          setIsMaximized={setIsMaximized}
          webcontainerInstance={webcontainerInstance}
          filesReady={filesReady}
          fileSystemTree={fileSystemTree}
        />
      </ResizablePanelGroup>
    </div>
  );
}
