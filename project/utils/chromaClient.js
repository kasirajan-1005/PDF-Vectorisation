// ─────────────────────────────────────────────────────────────────
//  utils/chromaClient.js
//  Helper functions for interacting with ChromaDB.
//
//  ChromaDB is a vector database — it stores embeddings and lets
//  you search for the most *similar* ones to a query embedding.
// ─────────────────────────────────────────────────────────────────

import { ChromaClient } from "chromadb";

// Read config from environment variables (loaded by dotenv in the caller)
const CHROMA_URL = process.env.CHROMA_URL || "http://localhost:8000";
const COLLECTION_NAME = process.env.COLLECTION_NAME || "pdf_chunks";

// Create a single ChromaDB client instance shared across the app
const client = new ChromaClient({ path: CHROMA_URL });

/**
 * Returns the ChromaDB collection, creating it if it doesn't exist yet.
 * We set the embedding function to "none" because we pass our own embeddings.
 *
 * @returns {Promise<Collection>}
 */
export async function getCollection() {
  // getOrCreateCollection will reuse an existing collection or make a new one
  const collection = await client.getOrCreateCollection({
    name: COLLECTION_NAME,
    // Tell Chroma we'll supply embeddings ourselves (no built-in function needed)
    embeddingFunction: null,
    metadata: { "hnsw:space": "cosine" }, // Use cosine similarity for search
  });

  return collection;
}

/**
 * Stores chunks and their embeddings in ChromaDB.
 *
 * @param {Array<{ text: string, page: number, chunkIndex: number }>} chunks
 * @param {number[][]} embeddings - Matching embeddings for each chunk.
 */
export async function storeChunks(chunks, embeddings) {
  const collection = await getCollection();

  // ChromaDB needs:
  //   ids         — unique string identifier for each document
  //   embeddings  — the vector for each document
  //   documents   — the raw text (returned in query results)
  //   metadatas   — arbitrary key-value data (we store page number here)

  const ids = chunks.map(
    (chunk, i) => `chunk_${chunk.page}_${chunk.chunkIndex}_${i}`
  );

  const documents = chunks.map((chunk) => chunk.text);

  const metadatas = chunks.map((chunk) => ({
    page: chunk.page,
    chunkIndex: chunk.chunkIndex,
  }));

  // Upsert = insert or update — safe to re-run ingestion without duplicates
  await collection.upsert({
    ids,
    embeddings,
    documents,
    metadatas,
  });

  console.log(`💾 Stored ${chunks.length} chunk(s) in ChromaDB collection "${COLLECTION_NAME}".`);
}

/**
 * Queries ChromaDB for the most semantically similar chunks.
 *
 * @param {number[]} queryEmbedding - The embedding of the user's question.
 * @param {number}   topK           - How many results to return.
 * @returns {Promise<Array<{ text: string, page: number, score: number }>>}
 */
export async function querySimilarChunks(queryEmbedding, topK = 3) {
  const collection = await getCollection();

  const results = await collection.query({
    queryEmbeddings: [queryEmbedding], // Wrap in array — Chroma supports batch queries
    nResults: topK,
    include: ["documents", "metadatas", "distances"], // What to return
  });

  // Reshape the nested results into a clean flat array
  const documents = results.documents[0];
  const metadatas = results.metadatas[0];
  const distances = results.distances[0];

  return documents.map((doc, i) => ({
    text: doc,
    page: metadatas[i].page,
    // Chroma returns cosine *distance* (0 = identical, 2 = opposite).
    // Convert to a similarity score between 0 and 1.
    score: parseFloat((1 - distances[i] / 2).toFixed(4)),
  }));
}
