import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { 
  FullRAG, 
  QueryText, 
  OpenAIProvider, 
  MilvusVectorStore, 
  Neo4jGraphStore 
} from "../src";
import * as dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Vitest environment fix for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from server/.env
dotenv.config({ path: path.resolve(__dirname, "../../../server/.env") });

describe("FullRAG E2E (Real Integration)", () => {
  let rag: FullRAG;
  let neo4jStore: Neo4jGraphStore;

  const {
    OPENAI_API_KEY,
    MILVUS_ADDRESS,
    NEO4J_URI,
    NEO4J_USER,
    NEO4J_PASSWORD
  } = process.env;

  beforeAll(async () => {
    const openai = new OpenAIProvider(OPENAI_API_KEY!);
    const milvus = new MilvusVectorStore(MILVUS_ADDRESS!, "rag_chunks");
    neo4jStore = new Neo4jGraphStore(NEO4J_URI!, NEO4J_USER!, NEO4J_PASSWORD!);

    rag = new FullRAG(milvus, openai, openai, neo4jStore);
  });

  afterAll(async () => {
    await neo4jStore.close();
  });

  it("should perform a real Naive RAG query", async () => {
    const query = "What are the main features of PureCore?" as QueryText;
    const result = await rag.naive(query);
    console.log("[E2E] Naive RAG Result:", result);
    expect(result).toBeDefined();
    expect(typeof result).toBe("string");
  });

  it("should perform a real Semantic Temporal Graph RAG query", async () => {
    const query = "What happened after the project started?" as QueryText;
    const result = await rag.semanticTemporalGraph(query);
    console.log("[E2E] Semantic Temporal Graph RAG Result:", result);
    expect(result).toBeDefined();
  });

  it("should perform a real Agentic RAG query", async () => {
    const query = "Summarize the project architecture." as QueryText;
    const result = await rag.agentic(query);
    console.log("[E2E] Agentic RAG Result:", result);
    expect(result).toBeDefined();
  });
});
