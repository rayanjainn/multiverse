import express from "express";
import cors from "cors";
import { chatController } from "./controllers/chatController.js";
import { templateController } from "./controllers/templateController.js";

const app = express();
app.use(cors());
app.use(express.json());

app.post("/template", templateController);
app.post("/chat", chatController);

app.listen(3000, () => {
  console.log("Server started on port 3000");
});
