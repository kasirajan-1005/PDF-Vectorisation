// ─────────────────────────────────────────────────────────────────
//  utils/embedder.js
//  Generates vector embeddings using OpenAI's embedding model.
//
//  What is an embedding?
//  It's a list of numbers (a vector) that captures the *meaning*
//  of a piece of text. Texts with similar meanings end up with
//  similar vectors — that's how semantic search works.
// ─────────────────────────────────────────────────────────────────

import OpenAI from "openai";

// Initialise the OpenAI client — it automatically reads OPENAI_API_KEY from .env
const openai = new OpenAI();

// The model we're using: small, fast, cheap, and great for RAG pipelines
const EMBEDDING_MODEL = "text-embedding-3-small";

/**
 * Generates an embedding vector for a single text string.
 *
 * @param {string} text - The text to embed.
 * @returns {Promise<number[]>} A 1536-dimensional vector.
 */
export async function embedText(text) {
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  });

  // The embedding lives inside the first (and only) item in the data array
  return response.data[0].embedding;
}

/**
 * Generates embeddings for a batch of texts.
 * Sends them all in one API call to save time and reduce costs.
 *
 * @param {string[]} texts - Array of text strings to embed.
 * @returns {Promise<number[][]>} Array of embedding vectors (same order as input).
 */
export async function embedBatch(texts) {
  if (texts.length === 0) return [];

  console.log(`🔢 Generating embeddings for ${texts.length} chunk(s)...`);

  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: texts, // OpenAI accepts up to 2048 inputs per call
  });

  // Sort by index to ensure order matches the input array
  const sorted = response.data.sort((a, b) => a.index - b.index);
  return sorted.map((item) => item.embedding);
}
