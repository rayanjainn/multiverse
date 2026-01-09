import { Step, StepType } from "./types";

/*
 * Parse input XML and convert it into steps.
 * Eg: Input -
 * <boltArtifact id=\"project-import\" title=\"Project Files\">
 *  <boltAction type=\"file\" filePath=\"eslint.config.js\">
 *      import js from '@eslint/js';\nimport globals from 'globals';\n
 *  </boltAction>
 * <boltAction type="shell">
 *      node index.js
 * </boltAction>
 * </boltArtifact>
 *
 * Output -
 * [{
 *      title: "Project Files",
 *      status: "Pending"
 * }, {
 *      title: "Create eslint.config.js",
 *      type: StepType.CreateFile,
 *      code: "import js from '@eslint/js';\nimport globals from 'globals';\n"
 * }, {
 *      title: "Run command",
 *      code: "node index.js",
 *      type: StepType.RunScript
 * }]
 *
 * The input can have strings in the middle they need to be ignored
 */
export function parseXml(response: string): Step[] {
  const steps: Step[] = [];
  let stepId = 1;

  // Regular expression to find all boltArtifact elements
  const artifactRegex =
    /<boltArtifact[^>]*title="([^"]*)"[^>]*>([\s\S]*?)(?:<\/boltArtifact>|$)/g;
  let artifactMatch;

  while ((artifactMatch = artifactRegex.exec(response)) !== null) {
    const artifactTitle = artifactMatch[1] || "Project Files";
    const xmlContent = artifactMatch[2];

    // Add initial artifact step
    steps.push({
      id: stepId++,
      title: artifactTitle,
      description: "",
      type: StepType.CreateFolder,
      status: "pending",
    });

    // Regular expression to find boltAction elements within this artifact
    const actionRegex =
      /<boltAction\s+type="([^"]*)"(?:\s+filePath="([^"]*)")?>([\s\S]*?)(?:<\/boltAction>|$)/g;
    let actionMatch;

    while ((actionMatch = actionRegex.exec(xmlContent)) !== null) {
      const [, type, filePath, content] = actionMatch;

      if (type === "file") {
        steps.push({
          id: stepId++,
          title: `Create ${filePath || "file"}`,
          description: "",
          type: StepType.CreateFile,
          status: "pending",
          code: content.trim(),
          path: filePath,
        });
      } else if (type === "shell") {
        steps.push({
          id: stepId++,
          title: "Run command",
          description: "",
          type: StepType.RunScript,
          status: "pending",
          code: content.trim(),
        });
      }
    }
  }

  return steps;
}
