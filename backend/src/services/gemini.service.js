import ai from '../config/gemini.js';

const MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-4-hydrogen'];
const MAX_ATTEMPTS = 2;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isServiceUnavailable = (error) => Number(error?.status ?? error?.error?.code) === 503;

/**
 * Generate AI content using Google GenAI SDK
 * @param {string} prompt - The user prompt for content generation
 * @returns {Promise<string>} - Generated text response
 */
export const generateGeminiContent = async (prompt) => {
  try {
    if (!prompt) {
      throw new Error('Prompt is missing for Gemini generation');
    }
    // If API key is not configured, return a local mock response for development
    if (!process.env.GEMINI_API_KEY) {
      const mock = `Mock generated output for prompt: ${prompt}\n\n(This is a development fallback. Set GEMINI_API_KEY to use real GenAI.)`;
      return mock;
    }

    let lastError;

    for (const model of MODELS) {
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
        try {
          const response = await ai.models.generateContent({ model, contents: prompt });
          return response.text || '';
        } catch (error) {
          lastError = error;
          if (!isServiceUnavailable(error)) throw error;

          if (attempt < MAX_ATTEMPTS) {
            console.warn(`Gemini model ${model} returned 503; retrying attempt ${attempt + 1}/${MAX_ATTEMPTS}.`);
            await sleep(2000 * attempt);
          } else {
            console.warn(`Gemini model ${model} is still unavailable; trying the next model.`);
          }
        }
      }
    }

    throw new Error(`All configured Gemini models returned 503. Last error: ${lastError?.message || 'Unknown error'}`);
  } catch (error) {
    console.error('Gemini Service Error:', error);
    throw new Error(`AI Generation failed: ${error.message}`);
  }
};