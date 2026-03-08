export type Brand<K, T> = K & { __brand: T };

export type QueryText = Brand<string, "QueryText">;
export type ChunkContent = Brand<string, "ChunkContent">;
export type EmbeddingVector = Brand<number[], "EmbeddingVector">;
export type DocumentId = Brand<string, "DocumentId">;
export type Score = Brand<number, "Score">;

export type Timestamp = Brand<number, "Timestamp">;

export interface RAGChunk {
  id: string;
  content: ChunkContent;
  documentId: DocumentId;
  metadata: Record<string, unknown> & { timestamp?: Timestamp };
  score?: Score;
}

export interface VectorStore {
  search(vector: EmbeddingVector, limit: number, filter?: Record<string, any>): Promise<RAGChunk[]>;
}

export interface GraphStore {
  getRelated(chunkId: string): Promise<RAGChunk[]>;
  getTemporalSequence(chunkId: string, limit: number): Promise<RAGChunk[]>;
}

export interface EmbeddingProvider {
  embed(text: string): Promise<EmbeddingVector>;
}

export interface LLMProvider {
  complete(prompt: string): Promise<string>;
}
