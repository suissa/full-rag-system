const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PAGEINDEX_DIR = path.join(__dirname, '..', 'pageindex');
const PYTHON_CMD = process.platform === 'win32' ? 'python' : 'python3';

/**
 * Executa o PageIndex para processar um documento PDF/MD
 * @param {string} filePath - Caminho do arquivo PDF ou MD
 * @param {string} fileType - Tipo do arquivo ('pdf' ou 'md')
 * @param {object} options - Opções adicionais
 * @returns {Promise<object>} - Resultado do processamento
 */
async function processDocument(filePath, fileType = 'pdf', options = {}) {
  return new Promise((resolve, reject) => {
    const args = [
      path.join(PAGEINDEX_DIR, 'run_pageindex.py'),
      `--${fileType}_path`,
      filePath
    ];

    // Adiciona opções se fornecidas
    if (options.model) args.push('--model', options.model);
    if (options.tocCheckPages) args.push('--toc-check-pages', options.tocCheckPages.toString());
    if (options.maxPagesPerNode) args.push('--max-pages-per-node', options.maxPagesPerNode.toString());
    if (options.maxTokensPerNode) args.push('--max-tokens-per-node', options.maxTokensPerNode.toString());
    if (options.ifAddNodeId) args.push('--if-add-node-id', options.ifAddNodeId);
    if (options.ifAddNodeSummary) args.push('--if-add-node-summary', options.ifAddNodeSummary);
    if (options.ifAddDocDescription) args.push('--if-add-doc-description', options.ifAddDocDescription);

    const pythonProcess = spawn(PYTHON_CMD, args, {
      cwd: PAGEINDEX_DIR,
      env: { ...process.env }
    });

    let stdout = '';
    let stderr = '';

    pythonProcess.stdout.on('data', (data) => {
      stdout += data.toString();
      console.log(`[PageIndex] ${data.toString().trim()}`);
    });

    pythonProcess.stderr.on('data', (data) => {
      stderr += data.toString();
      console.error(`[PageIndex Error] ${data.toString().trim()}`);
    });

    pythonProcess.on('close', (code) => {
      if (code === 0) {
        try {
          // Tenta parsear o output como JSON se possível
          const output = stdout.trim();
          const jsonMatch = output.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            resolve(JSON.parse(jsonMatch[0]));
          } else {
            resolve({ success: true, output });
          }
        } catch (e) {
          resolve({ success: true, output: stdout });
        }
      } else {
        reject(new Error(`PageIndex process exited with code ${code}: ${stderr}`));
      }
    });

    pythonProcess.on('error', (err) => {
      reject(new Error(`Failed to start PageIndex: ${err.message}`));
    });
  });
}

/**
 * Consulta o PageIndex para responder uma pergunta
 * @param {string} question - Pergunta a ser respondida
 * @param {string} indexFile - Caminho do arquivo de índice gerado
 * @returns {Promise<object>} - Resposta com contexto
 */
async function queryIndex(question, indexFile) {
  return new Promise((resolve, reject) => {
    // O PageIndex usa um sistema de query embutido no run_pageindex.py
    // Aqui criamos um wrapper para consultar o índice existente
    const queryScript = path.join(PAGEINDEX_DIR, 'scripts', 'query.py') || 
                        path.join(PAGEINDEX_DIR, 'run_pageindex.py');
    
    const args = [
      queryScript,
      '--index_path',
      indexFile,
      '--query',
      question
    ];

    const pythonProcess = spawn(PYTHON_CMD, args, {
      cwd: PAGEINDEX_DIR,
      env: { ...process.env }
    });

    let stdout = '';
    let stderr = '';

    pythonProcess.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      stderr += data.toString();
      console.error(`[PageIndex Query Error] ${data.toString().trim()}`);
    });

    pythonProcess.on('close', (code) => {
      if (code === 0) {
        try {
          const output = stdout.trim();
          const jsonMatch = output.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            resolve(JSON.parse(jsonMatch[0]));
          } else {
            resolve({ answer: output, sources: [] });
          }
        } catch (e) {
          resolve({ answer: stdout, sources: [] });
        }
      } else {
        reject(new Error(`PageIndex query exited with code ${code}: ${stderr}`));
      }
    });

    pythonProcess.on('error', (err) => {
      reject(new Error(`Failed to start PageIndex query: ${err.message}`));
    });
  });
}

/**
 * Verifica se o Python está disponível
 * @returns {Promise<boolean>}
 */
async function checkPythonAvailability() {
  return new Promise((resolve) => {
    const pythonProcess = spawn(PYTHON_CMD, ['--version']);
    
    pythonProcess.on('close', (code) => {
      resolve(code === 0);
    });
    
    pythonProcess.on('error', () => {
      resolve(false);
    });
  });
}

module.exports = {
  processDocument,
  queryIndex,
  checkPythonAvailability
};
