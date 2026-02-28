import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";

const getAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing");
  return new GoogleGenAI({ apiKey });
};

export interface AgentResponse {
  content: string;
  thought?: string;
}

export interface AgentInstructions {
  storyWriter?: string;
  gameDeveloper?: string;
  soundDesigner?: string;
  balancingExpert?: string;
  documentationAgent?: string;
  testAgent?: string;
}

export interface BackendConfig {
  type: 'gemini' | 'ollama';
  ollama?: {
    url: string;
    model: string;
  };
}

const callOllama = async (config: NonNullable<BackendConfig['ollama']>, prompt: string, systemInstruction?: string, jsonMode = false) => {
  const response = await fetch(`${config.url}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.model,
      prompt: prompt,
      system: systemInstruction,
      stream: false,
      format: jsonMode ? 'json' : undefined
    })
  });
  if (!response.ok) throw new Error(`Ollama error: ${response.statusText}`);
  const data = await response.json();
  return data.response;
};

export const generateGameStory = async (prompt: string, instructions?: string, backend: BackendConfig = { type: 'gemini' }): Promise<AgentResponse> => {
  const systemInstruction = `You are a Creative Story Writer for browser games. 
    ${instructions ? `Additional Instructions: ${instructions}` : ''}`;
  const userPrompt = `Generate a detailed game concept based on: "${prompt}".
    Include:
    - Title
    - Genre
    - Setting
    - Main Conflict
    - 3 Key Locations
    - 2 Main Characters/Entities
    
    Format as Markdown.`;

  if (backend.type === 'ollama' && backend.ollama) {
    const content = await callOllama(backend.ollama, userPrompt, systemInstruction);
    return { content };
  }

  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `${systemInstruction}\n\n${userPrompt}`,
  });
  return { content: response.text || "" };
};

export const generateGameCode = async (story: string, instructions?: string, backend: BackendConfig = { type: 'gemini' }): Promise<{ html: string; css: string; js: string }> => {
  const systemInstruction = `You are a Game Developer. ${instructions ? `Additional Instructions: ${instructions}` : ''}`;
  const userPrompt = `Based on this story: "${story}", generate a complete, single-file playable browser game using HTML5 Canvas or DOM.
    Return the code in a JSON format with keys: html, css, js.`;

  let text = "";
  if (backend.type === 'ollama' && backend.ollama) {
    text = await callOllama(backend.ollama, userPrompt, systemInstruction, true);
  } else {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: `${systemInstruction}\n\n${userPrompt}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            html: { type: Type.STRING, description: "The HTML body content (no head/body tags)" },
            css: { type: Type.STRING, description: "The CSS styles" },
            js: { type: Type.STRING, description: "The JavaScript game logic" },
          },
          required: ["html", "css", "js"],
        },
      },
    });
    text = response.text || "{}";
  }

  try {
    return JSON.parse(text);
  } catch (e) {
    console.error("Failed to parse game code", e);
    return { html: "<div>Error generating game</div>", css: "", js: "" };
  }
};

export const generateSoundDesign = async (story: string, instructions?: string, backend: BackendConfig = { type: 'gemini' }): Promise<string> => {
  const systemInstruction = `You are a Sound Designer. ${instructions ? `Additional Instructions: ${instructions}` : ''}`;
  const userPrompt = `Based on this game story: "${story}", describe the soundscape, music themes, and sound effects needed.
    Provide a detailed sound design document in Markdown.`;

  if (backend.type === 'ollama' && backend.ollama) {
    return await callOllama(backend.ollama, userPrompt, systemInstruction);
  }

  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `${systemInstruction}\n\n${userPrompt}`,
  });
  return response.text || "";
};

export const generateBalancing = async (story: string, code: string, instructions?: string, backend: BackendConfig = { type: 'gemini' }): Promise<string> => {
  const systemInstruction = `You are a Game Balancing Expert. ${instructions ? `Additional Instructions: ${instructions}` : ''}`;
  const userPrompt = `Analyze the story and code:
    Story: ${story}
    Code: ${code}
    
    Suggest balancing tweaks for difficulty, progression, and mechanics.
    Provide a report in Markdown.`;

  if (backend.type === 'ollama' && backend.ollama) {
    return await callOllama(backend.ollama, userPrompt, systemInstruction);
  }

  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `${systemInstruction}\n\n${userPrompt}`,
  });
  return response.text || "";
};

export const generateDocumentation = async (story: string, code: string, instructions?: string, backend: BackendConfig = { type: 'gemini' }): Promise<string> => {
  const systemInstruction = `You are a Documentation Agent. ${instructions ? `Additional Instructions: ${instructions}` : ''}`;
  const userPrompt = `Create a comprehensive user manual and technical documentation for this game.
    Story: ${story}
    Code: ${code}
    
    Format as Markdown.`;

  if (backend.type === 'ollama' && backend.ollama) {
    return await callOllama(backend.ollama, userPrompt, systemInstruction);
  }

  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `${systemInstruction}\n\n${userPrompt}`,
  });
  return response.text || "";
};

export const generateTests = async (code: string, instructions?: string, backend: BackendConfig = { type: 'gemini' }): Promise<string> => {
  const systemInstruction = `You are a Test Agent. ${instructions ? `Additional Instructions: ${instructions}` : ''}`;
  const userPrompt = `Review the game code and identify potential bugs or edge cases.
    Code: ${code}
    
    Provide a bug report and testing plan in Markdown.`;

  if (backend.type === 'ollama' && backend.ollama) {
    return await callOllama(backend.ollama, userPrompt, systemInstruction);
  }

  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `${systemInstruction}\n\n${userPrompt}`,
  });
  return response.text || "";
};

export const generateGameAsset = async (prompt: string): Promise<string> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: {
      parts: [{ text: `Pixel art game asset: ${prompt}, high quality, game-ready.` }],
    },
    config: {
      imageConfig: { aspectRatio: "1:1" }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return "";
};
