import { Ollama } from "ollama";
import dotenv from "dotenv";

dotenv.config();

export const ollamaCloud = new Ollama({
  host: "https://ollama.com",
  headers: {
    Authorization: "Bearer " + process.env.OLLAMA_API_KEY,
  },
});

export const ollamaLocal = new Ollama({
  host: "http://localhost:11434",
});

export const templateModel = process.env.TEMPLATE_MODEL || "";
export const codeModel = process.env.CODE_MODEL || "";
