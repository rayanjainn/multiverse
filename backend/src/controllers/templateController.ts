import { Request, Response } from "express";
import { ollamaLocal, templateModel } from "../config/ollama.js";
import { BASE_PROMPT } from "../prompts.js";
import { basePrompt as nodeBasePrompt } from "../defaults/node.js";
import { basePrompt as reactBasePrompt } from "../defaults/react.js";

export const templateController = async (req: Request, res: Response) => {
  const prompt = req.body.prompt;

  try {
    const response = await ollamaLocal.chat({
      model: templateModel,
      messages: [
        {
          role: "user",
          content:
            "Return either node (for backend) or react (for frontend) based on what do you think this project should be. If you feel nothing specific is mentioned, go for react Only return a single word either 'node' or 'react'. Do not return anything extra",
        },
        { role: "user", content: prompt },
      ],
    });
    console.log(response);

    const answer = response.message.content.trim().toLowerCase();

    if (answer.includes("react")) {
      res.json({
        prompts: [
          BASE_PROMPT,
          `Here is an artifact that contains all files of the project visible to you.\nConsider the contents of ALL files in the project.\n\n${reactBasePrompt}\n\nHere is a list of files that exist on the file system but are not being shown to you:\n\n  - .gitignore\n  - package-lock.json\n`,
        ],
        uiPrompts: [reactBasePrompt],
      });
      return;
    }

    if (answer.includes("node")) {
      res.json({
        prompts: [
          `Here is an artifact that contains all files of the project visible to you.\nConsider the contents of ALL files in the project.\n\n${nodeBasePrompt}\n\nHere is a list of files that exist on the file system but are not being shown to you:\n\n  - .gitignore\n  - package-lock.json\n`,
        ],
        uiPrompts: [nodeBasePrompt],
      });
      return;
    }

    res.status(403).json({ message: "Invalid template type detected" });
  } catch (err) {
    console.error("Template error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};
