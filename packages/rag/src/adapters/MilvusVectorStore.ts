import { VectorStore, RAGChunk, EmbeddingVector, ChunkContent, DocumentId } from "../types/core";
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

export class MilvusVectorStore implements VectorStore {
  private readonly client: MilvusClient;
  private readonly collectionName: string;

  constructor(address: string, collectionName: string) {
    this.client = new MilvusClient({ address });
    this.collectionName = collectionName;
  }

  public async search(vector: EmbeddingVector, limit: number, filter?: Record<string, any>): Promise<RAGChunk[]> {
    const searchRes = await this.client.search({
      collection_name: this.collectionName,
      vector: vector,
      filter: this.buildFilter(filter),
      limit: limit,
      output_fields: ["chunk_text", "doc_id", "id", "timestamp"]
    });

    return searchRes.results.map((hit: any) => ({
      id: hit.id,
      content: hit.chunk_text as ChunkContent,
      documentId: hit.doc_id as DocumentId,
      metadata: { timestamp: hit.timestamp },
    }));
  }

  private buildFilter(filter?: Record<string, any>): string {
    if (!filter) return "";
    // Simplified filter builder
    return Object.entries(filter)
      .map(([key, value]) => `${key} == ${typeof value === 'string' ? `'${value}'` : value}`)
      .join(" and ");
  }
}
