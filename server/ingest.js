import "dotenv/config";
import { OpenAI } from "openai";
import { index } from "./pineconeClient.js";
import fs from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// 1. Read file
const text = fs.readFileSync(path.join(__dirname, "../data/faq.txt"), "utf-8");
console.log("Text length:", text.length);

// 2. Chunk
function chunkText(text, size = 500, overlap = 100) {
  const chunks = [];
  let i = 0;
  while (i < text.length) {
    chunks.push(text.slice(i, i + size));
    i += size - overlap;
  }
  return chunks.filter((c) => c.trim().length > 0);
}
const chunks = chunkText(text);
console.log("Chunks created:", chunks.length);

// 3. Embed
async function embedChunks(chunks) {
  const records = [];
  for (let i = 0; i < chunks.length; i++) {
    console.log(`Embedding chunk ${i}...`);
    const res = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: chunks[i],
    });
    records.push({
      id: `chunk-${i}`,
      values: res.data[0].embedding,
      metadata: { text: chunks[i] },
    });
  }
  return records;
}

// 4. Upsert — v7 syntax
console.log("Clearing old vectors...");
await index.deleteAll();
console.log("Old vectors cleared ✅");

const records = await embedChunks(chunks);
console.log("Records built:", records.length);

console.log("Records built:", records.length);
console.log("Is array:", Array.isArray(records));
console.log("Record 0 keys:", Object.keys(records[0]));
console.log("Values is array:", Array.isArray(records[0].values));
console.log("Values length:", records[0].values.length);
console.log("Index target:", index.target);

await index.upsert({ records });
console.log(`✅ Ingested ${records.length} chunks into Pinecone!`);
