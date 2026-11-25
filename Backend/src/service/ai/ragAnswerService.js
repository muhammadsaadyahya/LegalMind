import { GoogleGenAI } from "@google/genai";
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
});

export async function generateAnswer(question, contexts) {
  // contexts are { chunk, score } objects from retrievalService
  const contextText = contexts.map((c) => c.chunk ?? c).join("\n\n---\n\n");

  const prompt = `
You are a helpful legal assistant.

Answer the question using ONLY the document excerpts below. Do not use outside
knowledge or make assumptions beyond what the excerpts say.

If the answer is not contained in the excerpts, say clearly that the document
does not contain that information. Do not guess.

Context:
${contextText}

Question:
${question}

Answer concisely and clearly, citing the relevant excerpts.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      systemInstruction: "You are a helpful legal assistant.",
    },
  });

  return response.text;
}
