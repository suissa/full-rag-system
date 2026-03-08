const OpenAI = require('openai');
require('dotenv').config();

// Placeholder for real OpenAI client. 
// If API Key is 'sk-placeholder' or missing, we will mock the responses.
const apiKey = process.env.OPENAI_API_KEY;
const isMock = !apiKey || apiKey === 'sk-placeholder' || apiKey.startsWith('sk-placeholder');

const openai = isMock ? null : new OpenAI({ apiKey });

const getEmbedding = async (text) => {
  if (isMock) {
    console.log('Using Mock Embedding (1536 dim)');
    return Array(1536).fill(0).map(() => Math.random());
  }
  try {
    const response = await openai.embeddings.create({
      model: "text-embedding-ada-002",
      input: text,
    });
    return response.data[0].embedding;
  } catch (error) {
    console.error('OpenAI Embedding Error:', error);
    throw error;
  }
};

const getCompletion = async (prompt) => {
  if (isMock) {
    return "This is a mock response from the RAG system because no valid OpenAI API key was provided. The system processed your request using the configured databases.";
  }
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
    });
    return response.choices[0].message.content;
  } catch (error) {
    console.error('OpenAI Completion Error:', error);
    throw error;
  }
};

module.exports = { getEmbedding, getCompletion };
