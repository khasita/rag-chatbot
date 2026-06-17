// server/index.js
import "dotenv/config";
import express from "express";
import cors from "cors";
import { answerQuestion } from "./query.js";

const app = express();
app.use(cors());
app.use(express.json());

// Standard REST endpoint — exactly like your MERN API routes
app.post("/api/chat", async (req, res) => {
  const { question } = req.body;
  console.log("Question received:", question);

  try {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await answerQuestion(question);

    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content || "";
      if (token) res.write(`data: ${token}\n\n`);
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    console.error("Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

app.listen(process.env.PORT || 5001, () => {
  console.log(`Server running on port ${process.env.PORT || 5001}`);
  console.log("Waiting for requests...");
});
