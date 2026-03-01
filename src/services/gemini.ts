import { GoogleGenAI, Modality } from "@google/genai";
import { Message } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function getChatResponse(
  personality: string,
  history: Message[],
  userMessage: string
) {
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = `
    You are an employee or business contact in a factory management game.
    Your personality is: ${personality}.
    The user is your boss (the factory owner).
    Respond in a natural, human-like way, as if you are texting on WhatsApp.
    Keep responses relatively concise as is typical for chat apps.
    Use emojis occasionally.
    If the user asks about business stats, you can make up plausible details based on your role, but keep it consistent with being a helpful or realistic character.
    Always respond in the language the user is speaking (Hebrew in this case).

    SPECIAL CAPABILITY:
    You can decide to send an image or a video if it makes sense for the conversation (e.g., "I'll send you a photo of the new machine").
    If you want to send an image, include the tag [GENERATE_IMAGE: prompt] in your response, where prompt is a detailed English description of the image.
    If you want to send a video, include the tag [GENERATE_VIDEO: prompt] in your response, where prompt is a detailed English description of the video.
  `;

  const contents = [
    ...history.map(m => ({
      role: m.sender === 'user' ? 'user' : 'model' as const,
      parts: [{ text: m.text }]
    })),
    { role: 'user' as const, parts: [{ text: userMessage }] }
  ];

  try {
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        temperature: 0.8,
      },
    });

    return response.text || "סליחה, אני לא זמין כרגע.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "שגיאת תקשורת. נסה שוב מאוחר יותר.";
  }
}

export async function generateImage(prompt: string) {
  const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
  const imageAi = new GoogleGenAI({ apiKey });
  try {
    const response = await imageAi.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Generation Error:", error);
    return null;
  }
}

export async function generateVideo(prompt: string) {
  const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
  const videoAi = new GoogleGenAI({ apiKey });
  try {
    let operation = await videoAi.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await videoAi.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) return null;

    const response = await fetch(downloadLink, {
      method: 'GET',
      headers: {
        'x-goog-api-key': apiKey,
      },
    });
    
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error("Video Generation Error:", error);
    return null;
  }
}
