import { 
  QueryText, 
  RAGChunk, 
  VectorStore, 
  EmbeddingProvider, 
  LLMProvider,
  Score
} from "../types/core";

export interface GraphStore {
  getRelated(chunkId: string): Promise<RAGChunk[]>;
  getTemporalSequence(chunkId: string, limit: number): Promise<RAGChunk[]>;
}

export class FullRAG {
  constructor(
    private readonly vectorStore: VectorStore,
    private readonly embeddingProvider: EmbeddingProvider,
    private readonly llm: LLMProvider,
    private readonly graphStore?: GraphStore
  ) {}

  public async naive(query: QueryText): Promise<string> {
    const vector = await this.embeddingProvider.embed(query);
    const chunks = await this.vectorStore.search(vector, 3);
    return this.generateFromChunks(query, chunks);
  }

  public async subQuery(query: QueryText): Promise<string> {
    const decompositionPrompt = `Decompose this complex query into 3 simpler sub-queries, one per line:\n${query}`;
    const subQueriesRaw = await this.llm.complete(decompositionPrompt);
    const subQueries = subQueriesRaw.split("\n").filter(q => q.trim().length > 0) as QueryText[];

    const allChunks: RAGChunk[] = [];
    for (const subQ of subQueries) {
      const vector = await this.embeddingProvider.embed(subQ);
      const chunks = await this.vectorStore.search(vector, 2);
      allChunks.push(...chunks);
    }

    return this.generateFromChunks(query, this.deduplicateChunks(allChunks));
  }

  public async hyde(query: QueryText): Promise<string> {
    const hydePrompt = `Write a hypothetical paragraph that answers this question: ${query}`;
    const hypotheticalDoc = await this.llm.complete(hydePrompt);
    
    const vector = await this.embeddingProvider.embed(hypotheticalDoc);
    const chunks = await this.vectorStore.search(vector, 5);
    
    return this.generateFromChunks(query, chunks);
  }

  public async reRank(query: QueryText): Promise<string> {
    const vector = await this.embeddingProvider.embed(query);
    const initialChunks = await this.vectorStore.search(vector, 10);
    const reRankedChunks = await this.llmReRank(query, initialChunks);
    return this.generateFromChunks(query, reRankedChunks.slice(0, 3));
  }

  public async graph(query: QueryText): Promise<string> {
    if (!this.graphStore) return this.naive(query);

    const vector = await this.embeddingProvider.embed(query);
    const initialChunks = await this.vectorStore.search(vector, 2);
    
    const relatedChunks: RAGChunk[] = [];
    for (const chunk of initialChunks) {
      const related = await this.graphStore.getRelated(chunk.id);
      relatedChunks.push(...related);
    }

    return this.generateFromChunks(query, this.deduplicateChunks([...initialChunks, ...relatedChunks]));
  }

  public async semanticTemporalGraph(query: QueryText): Promise<string> {
    if (!this.graphStore) return this.naive(query);

    const temporalContextPrompt = `Extract temporal constraints from this query (e.g., specific years, relative order like 'after', 'before'). Respond in JSON { constraints: string[] } or {} if none:\n${query}`;
    const constraintsRaw = await this.llm.complete(temporalContextPrompt);
    
    const vector = await this.embeddingProvider.embed(query);
    const semanticChunks = await this.vectorStore.search(vector, 5);
    
    const temporalChunks: RAGChunk[] = [];
    for (const chunk of semanticChunks) {
        const sequence = await this.graphStore.getTemporalSequence(chunk.id, 2);
        temporalChunks.push(...sequence);
    }

    const combined = this.deduplicateChunks([...semanticChunks, ...temporalChunks]);
    
    const filteredContext = `Constraints: ${constraintsRaw}\n\nContext:\n${combined.map(c => `[${c.metadata.timestamp || 'No Date'}] ${c.content}`).join("\n---\n")}`;
    
    const finalPrompt = `Use the context and temporal constraints to answer the question accurately.\n\n${filteredContext}\n\nQuestion: ${query}\nAnswer:`;
    
    return this.llm.complete(finalPrompt);
  }

  public async agentic(query: QueryText, iterations = 0): Promise<string> {
    if (iterations > 3) return "Failed to find a satisfactory answer after 3 attempts.";

    const answer = await this.naive(query);
    const selfCorrectionPrompt = `Given the question: "${query}" and the answer: "${answer}", is this answer sufficient and correct? Respond with YES or NO followed by the reason.`;
    
    const feedback = await this.llm.complete(selfCorrectionPrompt);
    
    if (feedback.startsWith("YES")) return answer;

    // Recursive search with refined query if NO
    const refinedQueryPrompt = `Refine the user query to better find information based on this feedback: ${feedback}\nOriginal Query: ${query}`;
    const refinedQuery = await this.llm.complete(refinedQueryPrompt) as QueryText;
    
    return this.agentic(refinedQuery, iterations + 1);
  }

  private async llmReRank(query: QueryText, chunks: RAGChunk[]): Promise<RAGChunk[]> {
      const contexts = chunks.map((c, i) => `ID ${i}: ${c.content}`).join("\n");
      const rankingPrompt = `Given the query: "${query}", rank the following contexts by relevance. Output only the IDs in order of relevance, separated by commas:\n${contexts}`;
      const orderRaw = await this.llm.complete(rankingPrompt);
      const indices = orderRaw.split(",").map(id => parseInt(id.replace("ID ", "").trim(), 10));
      return indices.filter(idx => !isNaN(idx) && chunks[idx]).map(idx => chunks[idx]);
  }

  private deduplicateChunks(chunks: RAGChunk[]): RAGChunk[] {
    const seen = new Set<string>();
    return chunks.filter(c => {
      const isNew = !seen.has(c.id);
      seen.add(c.id);
      return isNew;
    });
  }

  private async generateFromChunks(query: QueryText, chunks: RAGChunk[]): Promise<string> {
    if (chunks.length === 0) return "No relevant information found.";
    const context = chunks.map(c => c.content).join("\n---\n");
    const prompt = `Context:\n${context}\n\nQuestion: ${query}\nAnswer:`;
    return this.llm.complete(prompt);
  }
}
