import { GoogleGenAI } from '@google/genai';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_AI_MODEL = process.env.GEMINI_AI_MODEL;

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

export const DEFAULT_SYSTEM_PROMPT = "Analyze the provided task description and provide clear, useful insights.";

export async function analyseContent(content, systemPrompt = DEFAULT_SYSTEM_PROMPT) {
  const response = await ai.models.generateContent({
    // model: 'gemini-3.5-flash-lite',
    model: GEMINI_AI_MODEL,
    contents: content,
    config: {
      systemInstruction: systemPrompt,
    },
  });
  return response.text;
}