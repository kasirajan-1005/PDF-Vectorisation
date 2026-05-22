// ─────────────────────────────────────────────────────────────────
//  ingest.js
//  Entry point for the ingestion pipeline.
//
//  Run with:  node ingest.js
//
//  What this script does, step by step:
//    1. Load environment variables from .env
//    2. Read the PDF and extract text per page
//    3. Split the text into overlapping chunks
//    4. Generate an embedding vector for every chunk (via OpenAI)
//    5. Store everything in ChromaDB
// ─────────────────────────────────────────────────────────────────

import "dotenv/config"; // Load .env variables FIRST, before anything else
import path from "path";
import { fileURLToPath } from "url";

import { extractPagesFromPDF } from "./utils/pdfReader.js";
import { chunkAllPages } from "./utils/chunker.js";
import { embedBatch } from "./utils/embedder.js";
import { storeChunks } from "./utils/chromaClient.js";

// ── Configuration ────────────────────────────────────────────────
// Resolve __dirname in ESM (it's not available by default)
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// PDF file to ingest — change PDF_PATH in .env to use a different file
const PDF_PATH = path.resolve(__dirname, process.env.PDF_PATH || "./sample.pdf");

// Chunking settings — feel free to tune these
const CHUNK_SIZE = 500;  // characters per chunk
const OVERLAP    = 100;  // characters shared between consecutive chunks

// ── Main ingestion function ───────────────────────────────────────
async function ingest() {
  console.log("═══════════════════════════════════════════════");
  console.log("  PDF Vectorisation Pipeline — Ingestion Start  ");
  console.log("═══════════════════════════════════════════════\n");

  // ── Step 1: Read the PDF ──────────────────────────────────────
  console.log(`📂 Reading PDF: ${PDF_PATH}`);
  const pages = await extractPagesFromPDF(PDF_PATH);

  if (pages.length === 0) {
    console.error("❌ No text could be extracted from the PDF. Is it a scanned image PDF?");
    process.exit(1);
  }

  // ── Step 2: Chunk the text ────────────────────────────────────
  console.log("\n✂️  Splitting text into overlapping chunks...");
  const chunks = chunkAllPages(pages, CHUNK_SIZE, OVERLAP);

  if (chunks.length === 0) {
    console.error("❌ No chunks were produced. The PDF may be empty.");
    process.exit(1);
  }

  // ── Step 3: Generate embeddings ───────────────────────────────
  console.log("\n🤖 Generating OpenAI embeddings...");
  const texts = chunks.map((c) => c.text);
  const embeddings = await embedBatch(texts);
  console.log(`✅ Got ${embeddings.length} embedding(s).`);

  // ── Step 4: Store in ChromaDB ─────────────────────────────────
  console.log("\n💾 Storing chunks and embeddings in ChromaDB...");
  await storeChunks(chunks, embeddings);

  // ── Done! ─────────────────────────────────────────────────────
  console.log("\n═══════════════════════════════════════════════");
  console.log("  ✅ Ingestion complete!                        ");
  console.log("  Run `npm start` to launch the query API.      ");
  console.log("═══════════════════════════════════════════════\n");
}

// Run the pipeline and catch any top-level errors
ingest().catch((err) => {
  console.error("\n❌ Ingestion failed:", err.message);
  process.exit(1);
});
