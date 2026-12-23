import { GoogleGenAI } from '@google/genai';

// Ensure karein ki aapke .env file mein GEMINI_API_KEY defined ho
const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.error('CRITICAL ERROR: GEMINI_API_KEY is missing in environment variables.');
}

// Initialize the Google GenAI client
const ai = new GoogleGenAI({ apiKey: apiKey || 'DUMMY_KEY' });

export default ai;