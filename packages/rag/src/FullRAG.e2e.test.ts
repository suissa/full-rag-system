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

describe("FullRAG E2E (Complete Strategy Validation)", () => {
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
    if (neo4jStore) await neo4jStore.close();
  });

  it("1. Naive RAG", async () => {
    const query = "What are the main features of PureCore?" as QueryText;
    const result = await rag.naive(query);
    expect(result).toBeDefined();
    console.log("[✓] Naive RAG verified");
  });

  it("2. Sub-Query Decomposition", async () => {
    const query = "Explain the architecture and the test dialect of the project." as QueryText;
    const result = await rag.subQuery(query);
    expect(result).toBeDefined();
    console.log("[✓] Sub-Query verified");
  });

  it("3. HyDE (Hypothetical Document Embeddings)", async () => {
    const query = "How does the system handle anti-fragility?" as QueryText;
    const result = await rag.hyde(query);
    expect(result).toBeDefined();
    console.log("[✓] HyDE verified");
  });

  it("4. Re-ranking", async () => {
    const query = "Show me the best practices for clean code in this project." as QueryText;
    const result = await rag.reRank(query);
    expect(result).toBeDefined();
    console.log("[✓] Re-ranking verified");
  });

  it("5. GraphRAG", async () => {
    const query = "What is the next steps after ingestion?" as QueryText;
    const result = await rag.graph(query);
    expect(result).toBeDefined();
    console.log("[✓] GraphRAG verified");
  });

  it("6. Agentic RAG", async () => {
    const query = "Analyze if the current implementation follows Object Calisthenics." as QueryText;
    const result = await rag.agentic(query);
    expect(result).toBeDefined();
    console.log("[✓] Agentic RAG verified");
  });

  it("7. Semantic Temporal Graph RAG", async () => {
    const query = "What happened after the project infrastructure was updated today?" as QueryText;
    const result = await rag.semanticTemporalGraph(query);
    expect(result).toBeDefined();
    console.log("[✓] Semantic Temporal Graph RAG verified");
  });
});
