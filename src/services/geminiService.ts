import { GoogleGenAI, Type } from "@google/genai";
import { Lesson, LanguageCode } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const geminiService = {
  async generateLesson(language: string, level: string): Promise<Lesson> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a language lesson for learning ${language} at ${level} level. 
      Include 5 vocabulary words or phrases with their translations, pronunciations, and example sentences.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            vocab: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  translation: { type: Type.STRING },
                  pronunciation: { type: Type.STRING },
                  example: { type: Type.STRING },
                },
                required: ["word", "translation", "example"],
              },
            },
          },
          required: ["title", "description", "vocab"],
        },
      },
    });

    const lessonData = JSON.parse(response.text || "{}");
    return {
      id: Math.random().toString(36).substring(7),
      ...lessonData,
    };
  },

  async getChatResponse(history: { role: 'user' | 'model', parts: { text: string }[] }[], language: string) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: history,
      config: {
        systemInstruction: `You are a friendly language tutor helping a student learn ${language}. 
        Keep your responses encouraging and relatively short. 
        If the student makes a mistake, gently correct them. 
        Use a mix of ${language} and English to help them understand.`,
      },
    });

    return response.text || "I'm sorry, I couldn't process that.";
  },

  async translateText(text: string, targetLanguage: string): Promise<string> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Translate the following text to ${targetLanguage}: "${text}"`,
    });
    return response.text || text;
  }
};
