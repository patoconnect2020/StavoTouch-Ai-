
import { ShoppableItem } from "../types";

export const generateRoomRedesign = async (
  baseImageBase64: string,
  stylePrompt: string,
  additionalInstructions: string = ""
): Promise<string> => {
  const base64Data = baseImageBase64.split(',')[1];
  
  const response = await fetch('/.netlify/functions/gemini', {
    method: 'POST',
    body: JSON.stringify({
      action: 'redesign',
      payload: {
        image: base64Data,
        style: stylePrompt,
        instructions: additionalInstructions
      }
    })
  });

  if (!response.ok) throw new Error("Failed to redesign room via proxy");
  const data = await response.json();
  
  if (data.image) {
    return `data:image/png;base64,${data.image}`;
  }

  throw new Error("No image data returned from AI Proxy");
};

export const getShoppableLinks = async (
  imageBase64: string,
  designContext: string
): Promise<{ text: string; links: ShoppableItem[] }> => {
  const base64Data = imageBase64.split(',')[1];

  const response = await fetch('/.netlify/functions/gemini', {
    method: 'POST',
    body: JSON.stringify({
      action: 'grounding',
      payload: {
        image: base64Data,
        context: designContext
      }
    })
  });

  if (!response.ok) throw new Error("Failed to get shoppable links via proxy");
  const data = await response.json();

  return {
    text: data.text || "Here are some items to match your new room style.",
    links: data.links || []
  };
};
