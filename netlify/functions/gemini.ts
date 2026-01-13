
import { GoogleGenAI } from "@google/genai";

export const handler = async (event: any) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { action, payload } = JSON.parse(event.body);
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    if (action === "redesign") {
      const { image, style, instructions } = payload;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            { inlineData: { data: image, mimeType: 'image/png' } },
            { text: `Reimagine this room in ${style} style. ${instructions} Keep basic structural layout but transform furniture/lighting.` },
          ],
        },
        config: { imageConfig: { aspectRatio: "16:9" } }
      });

      const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
      return {
        statusCode: 200,
        body: JSON.stringify({ image: part?.inlineData?.data })
      };
    }

    if (action === "grounding") {
      const { image, context } = payload;
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { inlineData: { data: image, mimeType: 'image/png' } },
            { text: `Analyze this redesigned room: "${context}". Suggest 3-5 key furniture pieces and find real shoppable links.` },
          ],
        },
        config: { tools: [{ googleSearch: {} }] },
      });

      const links = response.candidates?.[0]?.groundingMetadata?.groundingChunks
        ?.filter((c: any) => c.web)
        ?.map((c: any) => ({ title: c.web.title, uri: c.web.uri })) || [];

      return {
        statusCode: 200,
        body: JSON.stringify({ text: response.text, links })
      };
    }

    return { statusCode: 400, body: "Invalid Action" };
  } catch (error: any) {
    console.error("Proxy Error:", error);
    return { statusCode: 500, body: JSON.stringify({ error: error.message }) };
  }
};
