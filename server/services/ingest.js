const { milvusClient, driver } = require('../config/db');
const Document = require('../models/Document');
const { getEmbedding } = require('./openai');
const { DataType } = require('@zilliz/milvus2-sdk-node');

const COLLECTION_NAME = 'rag_chunks';
const DIMENSION = 1536;

const ensureMilvusCollection = async () => {
  try {
    const has = await milvusClient.hasCollection({ collection_name: COLLECTION_NAME });
    if (!has.value) {
      await milvusClient.createCollection({
        collection_name: COLLECTION_NAME,
        fields: [
          { name: 'id', data_type: DataType.Int64, is_primary_key: true, auto_id: true },
          { name: 'vector', data_type: DataType.FloatVector, dim: DIMENSION },
          { name: 'chunk_text', data_type: DataType.VarChar, max_length: 6000 },
          { name: 'doc_id', data_type: DataType.VarChar, max_length: 100 },
        ],
      });
      console.log(`Created Milvus collection: ${COLLECTION_NAME}`);
      // Index creation
      await milvusClient.createIndex({
        collection_name: COLLECTION_NAME,
        field_name: 'vector',
        index_type: 'IVF_FLAT',
        metric_type: 'L2',
        params: { nlist: 1024 }
      });
      await milvusClient.loadCollectionSync({ collection_name: COLLECTION_NAME });
    } else {
      await milvusClient.loadCollectionSync({ collection_name: COLLECTION_NAME });
    }
  } catch (e) {
    console.error('Milvus setup error:', e);
  }
};

const chunkText = (text, size = 500) => {
  const chunks = [];
  for (let i = 0; i < text.length; i += size) {
    chunks.push(text.slice(i, i + size));
  }
  return chunks;
};

const ingestDocument = async (file) => {
  await ensureMilvusCollection();

  const content = file.buffer.toString('utf-8');
  const filename = file.originalname;

  // 1. Save to MongoDB
  const doc = new Document({ filename, content });
  await doc.save();
  const docId = doc._id.toString();
  console.log(`Saved Document to MongoDB: ${docId}`);

  // 2. Process Chunks
  const chunks = chunkText(content);
  const chunkIds = [];

  const session = driver.session();

  try {
    // Create Document Node in Neo4j
    await session.run(
      'CREATE (d:Document {id: $id, filename: $filename})',
      { id: docId, filename }
    );

    let prevChunkId = null;

    for (let i = 0; i < chunks.length; i++) {
      const text = chunks[i];
      const vector = await getEmbedding(text);

      // Insert into Milvus
      // Note: Milvus insert returns IDs.
      const insertRes = await milvusClient.insert({
        collection_name: COLLECTION_NAME,
        fields_data: [{
          vector,
          chunk_text: text,
          doc_id: docId
        }]
      });

      // Milvus SDK insert returns mutation result. 
      // Depending on version, IDs might be in `IDs` or `int_ids`. 
      // For auto_id, we usually get list of IDs.
      // Assuming simplified flow here, we might not get exact ID easily for each row in batch if we did batch.
      // Since we do one by one here (inefficient but simple):
      const milvusId = insertRes.IDs.int_id.data[0];

      // Insert into Neo4j
      await session.run(`
                MATCH (d:Document {id: $docId})
                CREATE (c:Chunk {milvus_id: $milvusId, text: $text})
                CREATE (d)-[:HAS_CHUNK]->(c)
                ${prevChunkId ? 'WITH c MATCH (p:Chunk {milvus_id: $prevChunkId}) CREATE (p)-[:NEXT]->(c)' : ''}
            `, { docId, milvusId: milvusId.toString(), text: text.substring(0, 50) + "...", prevChunkId: prevChunkId ? prevChunkId.toString() : null });

      prevChunkId = milvusId;
    }

    console.log(`Ingested ${chunks.length} chunks for ${filename}`);

  } catch (error) {
    console.error('Ingestion Error:', error);
    throw error;
  } finally {
    await session.close();
  }

  return { success: true, docId };
};

module.exports = { ingestDocument };
