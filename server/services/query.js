const { milvusClient, driver } = require('../config/db');
const { getEmbedding, getCompletion } = require('./openai');

const COLLECTION_NAME = 'rag_chunks';

const queryHelper = async (queryText) => {
  const vector = await getEmbedding(queryText);

  // 1. Search Milvus
  // The search returns chunks.
  const searchRes = await milvusClient.search({
    collection_name: COLLECTION_NAME,
    vector: vector,
    filter: null,
    limit: 3,
    metric_type: 'L2', // Or IP
    output_fields: ['chunk_text', 'doc_id', 'id']
  });

  // searchRes.results is the array
  const hits = searchRes.results;

  if (!hits || hits.length === 0) {
    return { answer: "I couldn't find any relevant information in the documents." };
  }

  const session = driver.session();
  let context = "";

  try {
    for (const hit of hits) {
      const milvusId = hit.id;
      const text = hit.chunk_text;
      const docId = hit.doc_id;

      // 2. Graph Enhancement: Get Document Title and potentially next chunk
      const graphRes = await session.run(`
                MATCH (c:Chunk {milvus_id: $milvusId})<-[:HAS_CHUNK]-(d:Document)
                OPTIONAL MATCH (c)-[:NEXT]->(next:Chunk)
                RETURN d.filename as filename, next.text as next_text
            `, { milvusId: milvusId.toString() });

      let filename = "Unknown";
      let nextText = "";

      if (graphRes.records.length > 0) {
        filename = graphRes.records[0].get('filename');
        // nextText = graphRes.records[0].get('next_text') || ""; // Assuming we stored full text in Graph, but we only stored snippet in ingestion usually. 
        // Wait, in ingest.js I stored `text.substring(0, 50)`. So I can't retrieve full text from Graph unless I stored it.
        // But Milvus has `chunk_text`. 
        // So I only use Graph for Metadata/Structure here.
      }

      context += `\n--- Document: ${filename} ---\n${text}\n`;
    }
  } catch (e) {
    console.error("Graph Query Error:", e);
  } finally {
    await session.close();
  }

  // 3. Generate Answer
  const prompt = `You are a helpful assistant. Use the following context to answer the user's question.\n\nContext:\n${context}\n\nQuestion: ${queryText}\n\nAnswer:`;

  const answer = await getCompletion(prompt);

  return { answer, context };
};

module.exports = { queryHelper };
