import { GoogleGenAI } from '@google/genai';

export const DEFAULT_SYSTEM_PROMPT = "Analyze the provided task description and provide clear, useful insights.";

export const isAiConfigured = () => Boolean(
  process.env.GEMINI_API_KEY && process.env.GEMINI_AI_MODEL
);

export async function analyseContent(content, systemPrompt = DEFAULT_SYSTEM_PROMPT) {
  if (!isAiConfigured()) {
    throw new Error("AI analysis is not configured");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_AI_MODEL,
    contents: content,
    config: {
      systemInstruction: systemPrompt,
    },
  });
  return response.text;
}