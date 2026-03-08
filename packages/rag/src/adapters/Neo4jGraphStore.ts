import { GraphStore, RAGChunk, ChunkContent, DocumentId, Timestamp } from "../types/core";
import neo4j, { Driver } from "neo4j-driver";

export class Neo4jGraphStore implements GraphStore {
  private readonly driver: Driver;

  constructor(uri: string, user: string, pass: string) {
    this.driver = neo4j.driver(uri, neo4j.auth.basic(user, pass));
  }

  public async getRelated(chunkId: string): Promise<RAGChunk[]> {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `MATCH (c:Chunk {milvus_id: $id})-[:HAS_CHUNK|NEXT|RELATED]-(related:Chunk)
         RETURN related LIMIT 5`,
        { id: chunkId }
      );
      return result.records.map((rec: any) => this.mapRecordToChunk(rec.get("related")));
    } finally {
      await session.close();
    }
  }

  public async getTemporalSequence(chunkId: string, limit: number): Promise<RAGChunk[]> {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `MATCH (c:Chunk {milvus_id: $id})-[:NEXT*1..${limit}]->(next:Chunk)
         RETURN next ORDER BY next.timestamp ASC`,
        { id: chunkId }
      );
      return result.records.map((rec: any) => this.mapRecordToChunk(rec.get("next")));
    } finally {
      await session.close();
    }
  }

  private mapRecordToChunk(node: any): RAGChunk {
    const props = node.properties;
    return {
      id: props.milvus_id,
      content: props.text as ChunkContent,
      documentId: props.doc_id as DocumentId,
      metadata: { timestamp: props.timestamp as Timestamp },
    };
  }

  public async close() {
    await this.driver.close();
  }
}
