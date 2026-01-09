import { Step, StepType } from "./types";

export interface ParserCallbacks {
  onStepStarted: (step: Step) => void;
  onStepUpdate: (id: number, content: string) => void;
  onStepCompleted: (id: number) => void;
}

export class StreamingParser {
  private buffer = "";
  private currentStepId: number | null = null;
  private currentMarkupId: number | null = null;
  private nextId: number;
  private callbacks: ParserCallbacks;
  private inArtifact = false;
  private inAction = false;
  private existingPaths: Set<string>;

  constructor(
    nextId: number,
    existingPaths: Set<string>,
    callbacks: ParserCallbacks
  ) {
    this.nextId = nextId;
    this.existingPaths = existingPaths;
    this.callbacks = callbacks;
  }

  parse(chunk: string) {
    this.buffer += chunk;
    this.processBuffer();
  }

  private processBuffer() {
    let changed = true;
    while (changed) {
      changed = false;

      // First, check if we have a complete boltArtifact tag to parse
      if (!this.inArtifact && !this.inAction) {
        const artifactMatch = this.buffer.match(
          /<boltArtifact\s+id="([^"]+)"\s+title="([^"]+)">/
        );

        if (artifactMatch) {
          // Found complete artifact tag - process any markup before it
          const artifactIndex = artifactMatch.index!;

          if (artifactIndex > 0) {
            // There's text before the artifact - process it as Markup
            const markupContent = this.buffer
              .substring(0, artifactIndex)
              .trim();
            if (markupContent.length > 0) {
              if (this.currentMarkupId === null) {
                const newStep: Step = {
                  id: this.nextId++,
                  title: "Explanatory Text",
                  description: "",
                  type: StepType.Markup,
                  status: "in-progress" as const,
                  code: markupContent,
                };
                this.currentMarkupId = newStep.id;
                this.callbacks.onStepStarted(newStep);
              } else {
                this.callbacks.onStepUpdate(
                  this.currentMarkupId,
                  markupContent
                );
              }
            }
          }

          // Complete any existing markup step before processing artifact
          if (this.currentMarkupId !== null) {
            this.callbacks.onStepCompleted(this.currentMarkupId);
            this.currentMarkupId = null;
          }

          // Now process the artifact
          this.inArtifact = true;
          this.buffer = this.buffer.substring(
            artifactIndex + artifactMatch[0].length
          );
          changed = true;
          continue; // Restart the loop to process the artifact content
        }
      }

      // Handle text before an artifact/action starts (Markup) - when no artifact found yet
      if (!this.inArtifact && !this.inAction) {
        const partialArtifactStart = this.buffer.indexOf("<boltArtifact");

        if (partialArtifactStart !== -1) {
          // We have a partial artifact tag, wait for more data
          // But if we have enough buffer, we can safely extract text before it
          if (this.buffer.length > partialArtifactStart + 150) {
            // Enough buffer - extract text before partial tag
            const markupContent = this.buffer
              .substring(0, partialArtifactStart)
              .trim();
            if (markupContent.length > 0) {
              if (this.currentMarkupId === null) {
                const newStep: Step = {
                  id: this.nextId++,
                  title: "Explanatory Text",
                  description: "",
                  type: StepType.Markup,
                  status: "in-progress" as const,
                  code: markupContent,
                };
                this.currentMarkupId = newStep.id;
                this.callbacks.onStepStarted(newStep);
              } else {
                this.callbacks.onStepUpdate(
                  this.currentMarkupId,
                  markupContent
                );
              }
              this.buffer = this.buffer.substring(partialArtifactStart);
              changed = true;
            } else {
              // No text before partial tag, just wait
              return;
            }
          } else {
            // Not enough buffer yet, wait for more data
            return;
          }
        } else {
          // No artifact tag found - process as markup with safety buffer
          const safeContentLength =
            this.buffer.length > 20 ? this.buffer.length - 20 : 0;

          if (safeContentLength > 0) {
            const content = this.buffer.substring(0, safeContentLength);
            if (this.currentMarkupId === null) {
              const newStep: Step = {
                id: this.nextId++,
                title: "Explanatory Text",
                description: "",
                type: StepType.Markup,
                status: "in-progress" as const,
                code: content,
              };
              this.currentMarkupId = newStep.id;
              this.callbacks.onStepStarted(newStep);
            } else {
              this.callbacks.onStepUpdate(this.currentMarkupId, content);
            }
            this.buffer = this.buffer.substring(safeContentLength);
            changed = true;
          } else {
            // Not enough buffer yet
            return;
          }
        }
      }

      if (this.inArtifact && !this.inAction) {
        const actionMatch = this.buffer.match(
          /<boltAction\s+type="([^"]+)"(?:\s+filePath="([^"]+)")?>/
        );
        if (actionMatch) {
          this.inAction = true;
          const typeStr = actionMatch[1];
          const filePath = actionMatch[2] || "";

          let type: StepType;
          if (typeStr === "file") {
            type = this.existingPaths.has(filePath)
              ? StepType.EditFile
              : StepType.CreateFile;
          } else if (typeStr === "shell") {
            type = StepType.RunScript;
          } else {
            type = StepType.CreateFolder;
          }

          const newStep: Step = {
            id: this.nextId++,
            title: this.generateTitle(type, filePath),
            description: "",
            type: type,
            status: "in-progress" as const,
            code: "",
            path: filePath,
          };

          this.currentStepId = newStep.id;
          this.callbacks.onStepStarted(newStep);
          this.existingPaths.add(filePath);

          this.buffer = this.buffer.substring(
            actionMatch.index! + actionMatch[0].length
          );
          changed = true;
        } else if (this.buffer.includes("</boltArtifact>")) {
          this.inArtifact = false;
          this.buffer = this.buffer.substring(
            this.buffer.indexOf("</boltArtifact>") + 15
          );
          changed = true;
        }
      }

      if (this.inAction) {
        const endActionIndex = this.buffer.indexOf("</boltAction>");
        if (endActionIndex !== -1) {
          const content = this.buffer.substring(0, endActionIndex);
          if (this.currentStepId !== null) {
            this.callbacks.onStepUpdate(this.currentStepId, content);
            this.callbacks.onStepCompleted(this.currentStepId);
          }
          this.inAction = false;
          this.currentStepId = null;
          this.buffer = this.buffer.substring(endActionIndex + 13);
          changed = true;
        } else {
          if (this.buffer.length > 20) {
            const safeContentLength = this.buffer.length - 13;
            if (safeContentLength > 0) {
              const content = this.buffer.substring(0, safeContentLength);
              if (this.currentStepId !== null) {
                this.callbacks.onStepUpdate(this.currentStepId, content);
              }
              this.buffer = this.buffer.substring(safeContentLength);
              changed = true;
            }
          }
        }
      }
    }
  }

  private generateTitle(type: StepType, path: string): string {
    if (type === StepType.CreateFile) return `Create ${path}`;
    if (type === StepType.EditFile) return `Edit ${path}`;
    if (type === StepType.RunScript) return `Run command`;
    return "Action";
  }
}
