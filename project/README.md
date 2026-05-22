# 📄 PDF Vectorisation Pipeline

A beginner-friendly **Retrieval-Augmented Generation (RAG)** pipeline built with Node.js.

Upload any PDF → it gets split into chunks → each chunk is converted into a vector embedding via OpenAI → stored in ChromaDB → query it with plain English and get semantically relevant results back.

---

## 🗂 Project Structure

```
project/
│
├── ingest.js              ← Step 1: Read PDF, chunk, embed, store
├── server.js              ← Step 2: Express API for querying
│
├── utils/
│   ├── pdfReader.js       ← Extracts text per page using pdf-parse
│   ├── chunker.js         ← Splits text into overlapping chunks
│   ├── embedder.js        ← Calls OpenAI for embeddings
│   └── chromaClient.js    ← ChromaDB read/write helpers
│
├── chroma/                ← ChromaDB persistent storage (auto-created)
├── sample.pdf             ← Demo PDF (3 pages on machine learning)
├── create-sample-pdf.js   ← Script to regenerate sample.pdf
├── .env.example           ← Template — copy to .env and fill in your key
├── package.json
└── README.md
```

---

## ⚡ Quick Start

### Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18 + | https://nodejs.org |
| Docker | any | https://docs.docker.com/get-docker/ |
| OpenAI API key | — | https://platform.openai.com/api-keys |

---

### 1. Install dependencies

```bash
npm install
```

---

### 2. Add your OpenAI API key

Copy the example env file and fill in your key:

```bash
cp .env.example .env
```

Open `.env` and replace the placeholder:

```env
OPENAI_API_KEY=sk-your-real-key-here
```

Leave the other variables as-is for local development.

---

### 3. Start ChromaDB (via Docker)

ChromaDB is the vector database. The easiest way to run it locally is with Docker:

```bash
docker run -p 8000:8000 chromadb/chroma
```

You should see output like:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
```

> **No Docker?** Install the Python package instead:
> ```bash
> pip install chromadb
> chroma run --path ./chroma
> ```

---

### 4. Add your PDF

Replace `sample.pdf` with your own PDF, **or** use the provided sample:

```bash
# The sample PDF is already included — skip this step if you want to test first
```

If you want to point to a different file, update `.env`:

```env
PDF_PATH=./your-document.pdf
```

---

### 5. Run the ingestion pipeline

This reads your PDF, splits it into chunks, generates embeddings, and stores everything in ChromaDB.

```bash
npm run ingest
```

Expected output:
```
═══════════════════════════════════════════════
  PDF Vectorisation Pipeline — Ingestion Start
═══════════════════════════════════════════════

📂 Reading PDF: /path/to/project/sample.pdf
📄 Extracted text from 3 page(s).

✂️  Splitting text into overlapping chunks...
✂️  Created 12 chunk(s) from 3 page(s).

🤖 Generating OpenAI embeddings...
🔢 Generating embeddings for 12 chunk(s)...
✅ Got 12 embedding(s).

💾 Storing chunks and embeddings in ChromaDB...
💾 Stored 12 chunk(s) in ChromaDB collection "pdf_chunks".

═══════════════════════════════════════════════
  ✅ Ingestion complete!
  Run `npm start` to launch the query API.
═══════════════════════════════════════════════
```

---

### 6. Start the API server

```bash
npm start
```

Expected output:
```
═══════════════════════════════════════════════
  PDF Vectorisation API — Listening on :3000
═══════════════════════════════════════════════
  GET  http://localhost:3000/       — health check
  POST http://localhost:3000/query  — semantic search
═══════════════════════════════════════════════
```

---

### 7. Test the API

#### Health check

```bash
curl http://localhost:3000/
```

```json
{
  "status": "ok",
  "message": "PDF Vectorisation API is running 🚀",
  "endpoints": {
    "query": "POST /query  →  { query: string, top_k?: number }"
  }
}
```

#### Semantic search query

```bash
curl -X POST http://localhost:3000/query \
  -H "Content-Type: application/json" \
  -d '{"query": "What is supervised learning?", "top_k": 3}'
```

#### Example API response

```json
{
  "query": "What is supervised learning?",
  "top_k": 3,
  "results": [
    {
      "rank": 1,
      "score": 0.9312,
      "page": 2,
      "text": "Supervised Learning: The model learns from labelled examples. For each input in the training set there is a corresponding correct output. Common examples include email spam detection, image classification, and house price prediction."
    },
    {
      "rank": 2,
      "score": 0.8741,
      "page": 1,
      "text": "The process begins with training data — a large dataset used to teach the model how to make predictions or decisions. During training, the algorithm adjusts its internal parameters to minimise prediction errors."
    },
    {
      "rank": 3,
      "score": 0.8104,
      "page": 3,
      "text": "Training deep networks requires large amounts of labelled data and significant compute power, often provided by GPUs or specialised hardware such as TPUs."
    }
  ]
}
```

**Fields explained:**

| Field | Description |
|-------|-------------|
| `rank` | Result position (1 = most relevant) |
| `score` | Cosine similarity score — `1.0` means identical, `0.0` means unrelated |
| `page` | Page number in the original PDF where this chunk came from |
| `text` | The actual text chunk returned |

---

## 🔧 Configuration

All settings live in `.env`:

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENAI_API_KEY` | *(required)* | Your OpenAI API key |
| `CHROMA_URL` | `http://localhost:8000` | ChromaDB server URL |
| `COLLECTION_NAME` | `pdf_chunks` | Name of the ChromaDB collection |
| `PDF_PATH` | `./sample.pdf` | Path to the PDF to ingest |
| `PORT` | `3000` | Port for the Express server |

---

## 🧠 How It Works

```
PDF File
   │
   ▼
[pdf-parse] — extract text, preserve page numbers
   │
   ▼
[chunker] — split into 500-char chunks with 100-char overlap
   │
   ▼
[OpenAI text-embedding-3-small] — convert each chunk to a 1536-dim vector
   │
   ▼
[ChromaDB] — store vectors + text + page metadata
   │
   ▼ (at query time)
[User query] → embed → cosine similarity search → top-K chunks returned
```

**Why overlapping chunks?**
If a sentence falls right at a chunk boundary, splitting it cleanly would lose context. Overlapping ensures that boundary sentences appear fully in at least one chunk.

**Why cosine similarity?**
Cosine similarity measures the *angle* between two vectors rather than their distance. It works well for embeddings because the direction of the vector encodes meaning, not its magnitude.

---

## 🐛 Troubleshooting

| Error | Likely cause | Fix |
|-------|-------------|-----|
| `ECONNREFUSED localhost:8000` | ChromaDB not running | Start with `docker run -p 8000:8000 chromadb/chroma` |
| `401 Unauthorized` from OpenAI | Invalid API key | Check `OPENAI_API_KEY` in `.env` |
| `PDF file not found` | Wrong path | Set `PDF_PATH` in `.env` |
| `No text could be extracted` | Scanned/image PDF | Use an OCR tool first (e.g. Adobe Acrobat, tesseract) |
| `429 Too Many Requests` | OpenAI rate limit | Wait a few seconds and retry; add delays for large PDFs |

---

## 📦 Dependencies

| Package | Purpose |
|---------|---------|
| `express` | HTTP server and routing |
| `pdf-parse` | Extract text from PDF files |
| `openai` | Call OpenAI Embeddings API |
| `chromadb` | Vector database client |
| `dotenv` | Load `.env` environment variables |

---

## 🚀 Next Steps

- **Add an LLM step** — pass the retrieved chunks to `gpt-4o` as context to generate a full answer (RAG)
- **Support multiple PDFs** — loop over a directory and ingest each file
- **Add a frontend** — a simple HTML form that calls `/query` and displays results
- **Persist ChromaDB** — mount a volume so data survives container restarts: `docker run -p 8000:8000 -v $(pwd)/chroma:/chroma/chroma chromadb/chroma`
