
import { GoogleGenAI, GenerateContentResponse, Modality, Type } from "@google/genai";

const API_KEY = process.env.API_KEY || "";

export interface AIAction {
  action: 'text' | 'generate' | 'animate' | 'analyze';
  reply: string;
  toolPrompt?: string;
}

export const geminiService = {
  // Use Gemini 3 to determine user intent and coordinate multi-modal actions
  determineIntent: async (message: string, history: any[] = []): Promise<AIAction> => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        ...history,
        { role: 'user', parts: [{ text: message }] }
      ],
      config: {
        systemInstruction: `You are MK AI, a production-ready multi-modal intelligence.
        Your goal is to decide the BEST action based on user input.
        - 'generate': If the user wants to see something new, an image, or art.
        - 'animate': If the user explicitly asks for movement, video, animation, or something cinematic.
        - 'analyze': If the user provides an image or asks about an existing visual (though usually handled by presence of image).
        - 'text': For conversation, facts, or questions.
        Return ONLY valid JSON: { "action": "text" | "generate" | "animate", "reply": "Introductory or final text", "toolPrompt": "Refined descriptive prompt for the visual tool if applicable" }`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            action: { type: Type.STRING, enum: ['text', 'generate', 'animate'] },
            reply: { type: Type.STRING },
            toolPrompt: { type: Type.STRING }
          },
          required: ['action', 'reply']
        }
      }
    });
    
    try {
      return JSON.parse(response.text || "{}") as AIAction;
    } catch (e) {
      return { action: 'text', reply: response.text || "I'm ready to help." };
    }
  },

  chat: async (message: string, history: { role: string, parts: { text: string }[] }[] = []) => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        ...history,
        { role: 'user', parts: [{ text: message }] }
      ],
      config: {
        systemInstruction: "You are MK AI. You understand Hindi, Hinglish, and English. Be creative and concise.",
      }
    });
    return response.text;
  },

  analyzeImage: async (base64Image: string, prompt: string = "Describe this image in detail.") => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const imagePart = {
      inlineData: {
        mimeType: 'image/png',
        data: base64Image.split(',')[1],
      },
    };
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [imagePart, { text: prompt }] },
    });
    return response.text;
  },

  generateImage: async (prompt: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const enhancedPrompt = `High resolution, cinematic lighting, 4k, professional art style: ${prompt}`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: enhancedPrompt }] },
      config: {
        imageConfig: { aspectRatio: "1:1" }
      }
    });

    for (const part of response.candidates?.[0]?.content.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated");
  },

  animateImage: async (base64Image: string, prompt: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt || 'Cinematic animation with smooth movement',
      image: {
        imageBytes: base64Image.split(',')[1],
        mimeType: 'image/png',
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '1:1'
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 8000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed");
    
    const res = await fetch(`${downloadLink}&key=${API_KEY}`);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },

  generateTTS: async (text: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || "";
  },

  decodePCM: async (base64: string, ctx: AudioContext): Promise<AudioBuffer> => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    
    const dataInt16 = new Int16Array(bytes.buffer);
    const numChannels = 1;
    const sampleRate = 24000;
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  }
};
