const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { processDocument, queryIndex, checkPythonAvailability } = require('../services/pageindex');

const router = express.Router();
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads', 'pageindex');
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

/**
 * POST /api/pageindex/ingest
 * Processa um documento PDF/MD com PageIndex
 */
router.post('/ingest', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nenhum arquivo enviado' });
    }

    // Verifica disponibilidade do Python
    const pythonAvailable = await checkPythonAvailability();
    if (!pythonAvailable) {
      return res.status(503).json({ 
        error: 'Python não está disponível. PageIndex requer Python instalado.' 
      });
    }

    const fileType = req.file.mimetype.includes('pdf') ? 'pdf' : 
                     req.file.mimetype.includes('markdown') || req.file.originalname.endsWith('.md') ? 'md' : 'pdf';
    
    const options = {
      model: req.body.model || 'gpt-4o-2024-11-20',
      tocCheckPages: req.body.tocCheckPages || 20,
      maxPagesPerNode: req.body.maxPagesPerNode || 10,
      maxTokensPerNode: req.body.maxTokensPerNode || 20000,
      ifAddNodeId: req.body.ifAddNodeId || 'yes',
      ifAddNodeSummary: req.body.ifAddNodeSummary || 'yes',
      ifAddDocDescription: req.body.ifAddDocDescription || 'yes'
    };

    const result = await processDocument(req.file.path, fileType, options);
    
    res.json({
      success: true,
      message: 'Documento processado com PageIndex',
      file: req.file.originalname,
      path: req.file.path,
      type: fileType,
      result
    });
  } catch (error) {
    console.error('PageIndex ingestion error:', error);
    res.status(500).json({ 
      error: 'Processamento com PageIndex falhou',
      details: error.message 
    });
  }
});

/**
 * POST /api/pageindex/query
 * Consulta um índice PageIndex
 */
router.post('/query', async (req, res) => {
  try {
    const { question, indexPath } = req.body;
    
    if (!question) {
      return res.status(400).json({ error: 'Pergunta é obrigatória' });
    }
    
    if (!indexPath) {
      return res.status(400).json({ error: 'Caminho do índice é obrigatório' });
    }

    const pythonAvailable = await checkPythonAvailability();
    if (!pythonAvailable) {
      return res.status(503).json({ 
        error: 'Python não está disponível. PageIndex requer Python instalado.' 
      });
    }

    const result = await queryIndex(question, indexPath);
    
    res.json({
      success: true,
      question,
      answer: result.answer || result.output,
      sources: result.sources || [],
      metadata: result
    });
  } catch (error) {
    console.error('PageIndex query error:', error);
    res.status(500).json({ 
      error: 'Consulta com PageIndex falhou',
      details: error.message 
    });
  }
});

/**
 * GET /api/pageindex/status
 * Verifica status do PageIndex
 */
router.get('/status', async (req, res) => {
  try {
    const pythonAvailable = await checkPythonAvailability();
    
    res.json({
      success: true,
      pageindex: {
        available: pythonAvailable,
        path: path.join(__dirname, '..', 'pageindex'),
        version: '1.0.0'
      }
    });
  } catch (error) {
    console.error('PageIndex status error:', error);
    res.status(500).json({ 
      error: 'Falha ao verificar status',
      details: error.message 
    });
  }
});

module.exports = router;
