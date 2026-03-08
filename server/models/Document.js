const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema({
  filename: String,
  content: String,
  uploadDate: { type: Date, default: Date.now },
  chunks: [String] // IDs of chunks
});

module.exports = mongoose.model('Document', DocumentSchema);
