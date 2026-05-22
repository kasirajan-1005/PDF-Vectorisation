// ─────────────────────────────────────────────────────────────────
//  server.js
//  Express API server — exposes a /query endpoint for semantic search.
//
//  Run with:  npm start   (or: node server.js)
//
//  Endpoint:
//    POST /query
//    Body: { "query": "your question here", "top_k": 3 }
// ─────────────────────────────────────────────────────────────────

import "dotenv/config"; // Must be first — loads .env before anything reads env vars
import express from "express";

import { embedText } from "./utils/embedder.js";
import { querySimilarChunks } from "./utils/chromaClient.js";

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────────
// Parse incoming JSON request bodies automatically
app.use(express.json());

// ── Health check ─────────────────────────────────────────────────
// Simple GET / so you can confirm the server is running
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    message: "PDF Vectorisation API is running 🚀",
    endpoints: {
      query: "POST /query  →  { query: string, top_k?: number }",
    },
  });
});

// ── POST /query ───────────────────────────────────────────────────
/**
 * Accepts a natural-language question, converts it to an embedding,
 * performs a cosine-similarity search in ChromaDB, and returns the
 * most relevant PDF chunks.
 *
 * Request body:
 *   {
 *     "query" : "What is machine learning?",   // required
 *     "top_k" : 3                               // optional, default 3
 *   }
 *
 * Response:
 *   {
 *     "query"   : "What is machine learning?",
 *     "top_k"   : 3,
 *     "results" : [
 *       { "rank": 1, "score": 0.91, "page": 2, "text": "..." },
 *       ...
 *     ]
 *   }
 */
app.post("/query", async (req, res) => {
  try {
    const { query, top_k } = req.body;

    // ── Validate input ──────────────────────────────────────────
    if (!query || typeof query !== "string" || query.trim().length === 0) {
      return res.status(400).json({
        error: "Missing or invalid `query` field. Provide a non-empty string.",
      });
    }

    const topK = Number.isInteger(top_k) && top_k > 0 ? top_k : 3;

    console.log(`\n🔍 Query: "${query}"  |  top_k: ${topK}`);

    // ── Step 1: Embed the query ─────────────────────────────────
    // Convert the user's question into the same vector space as our chunks
    const queryEmbedding = await embedText(query.trim());

    // ── Step 2: Semantic search in ChromaDB ────────────────────
    // Find the chunks whose embeddings are most similar to the query embedding
    const matches = await querySimilarChunks(queryEmbedding, topK);

    console.log(`✅ Found ${matches.length} result(s).`);

    // ── Step 3: Format and return results ──────────────────────
    const results = matches.map((match, index) => ({
      rank : index + 1,
      score: match.score,   // 0.0 – 1.0  (higher = more similar)
      page : match.page,
      text : match.text,
    }));

    return res.json({
      query,
      top_k : topK,
      results,
    });

  } catch (err) {
    console.error("❌ /query error:", err.message);

    // Send a user-friendly error (avoid leaking stack traces in production)
    return res.status(500).json({
      error: "Internal server error. Check the server logs for details.",
      detail: err.message,
    });
  }
});

// ── 404 fallback ──────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

// ── Start server ──────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log("═══════════════════════════════════════════════");
  console.log(`  PDF Vectorisation API — Listening on :${PORT}  `);
  console.log("═══════════════════════════════════════════════");
  console.log(`  GET  http://localhost:${PORT}/       — health check`);
  console.log(`  POST http://localhost:${PORT}/query  — semantic search`);
  console.log("═══════════════════════════════════════════════\n");
});
