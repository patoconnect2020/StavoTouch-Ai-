
import { GoogleGenAI } from "@google/genai";
import { ShoppableItem } from "../types";

export const generateRoomRedesign = async (
  baseImageBase64: string,
  stylePrompt: string,
  additionalInstructions: string = ""
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const base64Data = baseImageBase64.split(',')[1];
  const mimeType = baseImageBase64.split(';')[0].split(':')[1] || 'image/png';
  
  const prompt = `Reimagine this room in ${stylePrompt} style. ${additionalInstructions} 
  Keep the basic structural layout (walls, windows, floor) but completely transform the furniture, lighting, and decor to perfectly match the requested style. 
  Ensure high quality lighting and realistic textures.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        },
        { text: prompt },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: "16:9"
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }

  throw new Error("No image data returned from AI");
};

export const getShoppableLinks = async (
  imageBase64: string,
  designContext: string
): Promise<{ text: string; links: ShoppableItem[] }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `Analyze this redesigned room in the context of: "${designContext}". 
  Provide a brief description of the design and suggest 3-5 key furniture or decor pieces that can be bought to achieve this look. 
  Use Google Search to find real shoppable product links for these items.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            data: imageBase64.split(',')[1],
            mimeType: 'image/png',
          },
        },
        { text: prompt },
      ],
    },
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const links: ShoppableItem[] = [];
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  
  if (groundingChunks) {
    groundingChunks.forEach((chunk: any) => {
      if (chunk.web) {
        links.push({
          title: chunk.web.title,
          uri: chunk.web.uri
        });
      }
    });
  }

  return {
    text: response.text || "Here are some items to match your new room style.",
    links: links.slice(0, 5)
  };
};
