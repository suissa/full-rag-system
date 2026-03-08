const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { connectMongo, connectNeo4j, connectMilvus } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Connect to Databases
connectMongo();
connectNeo4j();
connectMilvus();

// Routes
app.use('/api', require('./routes/api'));
app.use('/api/pageindex', require('./routes/pageindex'));

app.get('/', (req, res) => {
  res.send('RAG System API is running');
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
