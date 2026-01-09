import { useState, useEffect } from "react";
import { Step, StepType } from "../types";
import { buildFileTree, FileItem } from "../components/FileExplorer";

export function useFileSystem(steps: Step[], filesReady: boolean) {
  const [fileTree, setFileTree] = useState<FileItem[]>([]);
  const [fileSystemTree, setFileSystemTree] = useState<any>(null);
  const [activeFile, setActiveFile] = useState<string | null>(null);

  const getFileContent = (path: string) => {
    // Get the latest step for this path (by ID, which represents creation order)
    const fileSteps = steps
      .filter(
        (s) =>
          s.path === path &&
          (s.type === StepType.CreateFile || s.type === StepType.EditFile)
      )
      .sort((a, b) => (b.id || 0) - (a.id || 0)); // Sort by ID descending to get latest first

    return fileSteps.length > 0 ? fileSteps[0].code || "" : "";
  };

  useEffect(() => {
    setFileTree(buildFileTree(steps));
  }, [steps]);

  useEffect(() => {
    if (filesReady && steps.length > 0) {
      const tree: any = {};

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
        .sort((a, b) => (a.id || 0) - (b.id || 0)) // Sort by ID ascending to process in order
        .forEach((step) => {
          if (step.path) {
            fileContentMap.set(step.path, step.code || "");
          }
        });

      // Build tree from the latest file contents
      fileContentMap.forEach((content, path) => {
        const parts = path.split("/");
        let current = tree;

        for (let i = 0; i < parts.length; i++) {
          const part = parts[i];
          const isFile = i === parts.length - 1;

          if (isFile) {
            current[part] = {
              file: {
                contents: content,
              },
            };
          } else {
            if (!current[part]) {
              current[part] = {
                directory: {},
              };
            }
            current = current[part].directory;
          }
        }
      });

      setFileSystemTree(tree);
    }
  }, [filesReady, steps]);

  return {
    fileTree,
    fileSystemTree,
    activeFile,
    setActiveFile,
    getFileContent,
  };
}
