# purecore-rag-system

This is a RAG (Retrieval-Augmented Generation) system utilizing:
- **MongoDB**: For fetching document Metadata and Content.
- **Milvus**: For Vector Search.
- **Neo4j**: For Graph-based context (Chunk relationships).
- **PageIndex**: Vectorless RAG using reasoning instead of similarity (for long/complex documents).
- **Express**: Backend API.
- **Vite + React + generic/shadcn**: Frontend.

## Prerequisites
- Node.js
- MongoDB running on `localhost:27017`
- Neo4j running on `localhost:7687` (User: neo4j, Pass: password)
- Milvus running on `localhost:19530`
- OpenAI API Key (Set in `server/.env`)
- **Python 3.x** (required for PageIndex feature)

## Setup

1. **Server**
   ```bash
   cd server
   npm install
   cp .env.example .env
   # Edit .env with your credentials
   node index.js
   ```

2. **Client**
   ```bash
   cd client
   npm install
   npm run dev
   ```

3. **PageIndex (Optional - Vectorless RAG)**
   ```bash
   cd server/pageindex
   pip3 install --upgrade -r requirements.txt
   ```

## Features
- **Ingestion**: Upload text files. System stores raw text in Mongo, chunks in Milvus (embeddings), and structure in Neo4j.
- **Chat**: Ask questions. System retrieves context from Milvus + Neo4j and generates answer via OpenAI.
- **PageIndex**: Alternative RAG approach using reasoning instead of vector similarity. Ideal for long, complex documents (financial reports, legal docs, academic books).

---

## PageIndex API Usage

### Check Status
```bash
GET /api/pageindex/status
```

### Ingest Document (PDF/Markdown)
```bash
POST /api/pageindex/ingest
Content-Type: multipart/form-data

Body:
- document: [file]
- model: "gpt-4o-2024-11-20" (optional)
- tocCheckPages: 20 (optional)
- maxPagesPerNode: 10 (optional)
```

### Query Index
```bash
POST /api/pageindex/query
Content-Type: application/json

{
  "question": "Your question here",
  "indexPath": "path/to/generated/index.json"
}
```

### Example with cURL
```bash
# Upload PDF
curl -X POST http://localhost:5000/api/pageindex/ingest \
  -F "document=@/path/to/document.pdf" \
  -F "model=gpt-4o-2024-11-20"

# Query
curl -X POST http://localhost:5000/api/pageindex/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What is the main finding?", "indexPath": "server/uploads/pageindex/index.json"}'
```
