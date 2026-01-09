import { Request, Response } from "express";
import { codeModel, ollamaCloud } from "../config/ollama.js";
import { getSystemPrompt } from "../prompts.js";

export const chatController = async (req: Request, res: Response) => {
  const messages = req.body.messages;

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Transfer-Encoding", "chunked");

  try {
    const response = await ollamaCloud.chat({
      model: codeModel,
      messages: [
        {
          role: "system",
          content: getSystemPrompt(),
        },
        ...messages,
      ],
      stream: true,
    });

    for await (const part of response) {
      if (part.message && part.message.content) {
        res.write(part.message.content);
      }
    }
    res.end();
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).end();
  }
};
