import { FullRAG, QueryText, RAGChunk, VectorStore, EmbeddingProvider, LLMProvider, GraphStore } from "../src";

// Mock implementations for testing
const mockVectorStore: VectorStore = {
  search: async () => [{ id: "1", content: "Test chunk" as any, documentId: "doc1" as any, metadata: {} }]
};

const mockEmbeddingProvider: EmbeddingProvider = {
  embed: async () => [0.1, 0.2, 0.3] as any
};

const mockLLMProvider: LLMProvider = {
  complete: async (prompt) => prompt.includes("Decompose") ? "SubQ1\nSubQ2" : "Mocked Answer"
};

const mockGraphStore: GraphStore = {
  getRelated: async () => [],
  getTemporalSequence: async () => []
};

// @ts-ignore
const { describe, it, expect } = (global as any);

describe("FullRAG", () => {
  const rag = new FullRAG(mockVectorStore, mockEmbeddingProvider, mockLLMProvider, mockGraphStore);

  it("should execute naive RAG", async () => {
    const result = await rag.naive("What is test?" as QueryText);
    expect(result).toBe("Mocked Answer");
  });

  it("should execute sub-query RAG", async () => {
    const result = await rag.subQuery("Complex query?" as QueryText);
    expect(result).toBe("Mocked Answer");
  });

  it("should execute HyDE RAG", async () => {
    const result = await rag.hyde("HyDE query?" as QueryText);
    expect(result).toBe("Mocked Answer");
  });

  it("should execute semantic temporal graph RAG", async () => {
    const result = await rag.semanticTemporalGraph("What happened after X?" as QueryText);
    expect(result).toBe("Mocked Answer");
  });
});
