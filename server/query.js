// server/query.js
import { OpenAI } from "openai";
import { index } from "./pineconeClient.js";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function answerQuestion(question) {
  // 1. Embed the user's question (same model as ingestion!)
  const queryEmbedding = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: question,
  });
  const vector = queryEmbedding.data[0].embedding;

  // 2. Search Pinecone for top 3 most similar chunks
  const results = await index.query({
    vector,
    topK: 3,
    includeMetadata: true,
  });
  const context = results.matches.map((m) => m.metadata.text).join("\n\n");

  // 3. Build the prompt — inject retrieved context
  const prompt = `You are a helpful assistant. Use ONLY the context below to answer.
If the answer isn't in the context, say "I don't have that information."

Context:
${context}

Question: ${question}`;

  // 4. Call GPT-4o with the grounded prompt
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: prompt }],
    stream: true, // stream tokens back in real-time
  });

  return response; // return the stream
}
