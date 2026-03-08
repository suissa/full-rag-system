const express = require('express');
const multer = require('multer');
const { ingestDocument } = require('../services/ingest');
const { queryHelper } = require('../services/query');

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({ storage });

router.post('/ingest', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const result = await ingestDocument(req.file);
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ingestion failed' });
  }
});

router.post('/chat', async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) return res.status(400).json({ error: 'Query required' });

    const result = await queryHelper(query);
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Chat processing failed' });
  }
});

module.exports = router;
