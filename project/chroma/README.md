# ChromaDB Persistent Storage

This directory is used by ChromaDB to persist vector data locally
when running ChromaDB in persistent mode.

If you are using the default Docker-based ChromaDB server,
this folder is not used — data lives inside the Docker container.

## Persistent Mode (Alternative Setup)

If you want to skip Docker and use ChromaDB's built-in persistence,
replace the client setup in `utils/chromaClient.js` with:

```js
import { ChromaClient } from "chromadb";

const client = new ChromaClient({
  path: "http://localhost:8000"
});
```

And start ChromaDB with:
```bash
chroma run --path ./chroma
```
