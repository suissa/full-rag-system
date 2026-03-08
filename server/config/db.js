const mongoose = require('mongoose');
const neo4j = require('neo4j-driver');
const { MilvusClient } = require('@zilliz/milvus2-sdk-node');
require('dotenv').config();

// MongoDB Connection
const connectMongo = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection error:', err);
  }
};

// Neo4j Connection
const driver = neo4j.driver(
  process.env.NEO4J_URI,
  neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD)
);

const connectNeo4j = async () => {
  try {
    await driver.verifyConnectivity();
    console.log('Neo4j connected');
  } catch (err) {
    console.error('Neo4j connection error:', err);
  }
};

// Milvus Connection
const milvusClient = new MilvusClient({
  address: process.env.MILVUS_ADDRESS,
});

const connectMilvus = async () => {
  try {
    await milvusClient.checkHealth();
    console.log('Milvus connected');
  } catch (err) {
    console.error('Milvus connection error:', err);
  }
};

module.exports = {
  connectMongo,
  connectNeo4j,
  connectMilvus,
  driver,
  milvusClient
};
