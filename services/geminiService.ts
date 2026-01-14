
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { ImageSize } from '../types';

export class GeminiService {
  /**
   * Helper to create a new GoogleGenAI instance with the current API key.
   */
  private static createAi() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  static async explainQuestion(questionTask: string, solution: string, userQuery?: string) {
    // Create instance right before the call to ensure latest API key is used.
    const ai = this.createAi();
    const prompt = userQuery 
      ? `Student asks: "${userQuery}". Problem: ${questionTask}. Solution Path: ${solution}.`
      : `Guide me through the logic of: ${questionTask}. Reference: ${solution}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          systemInstruction: `You are a Socratic Quant Mentor. 
          STRICT RULES:
          1. MAXIMUM BREVITY. Use bullet points for logic.
          2. TEACHER MODE: Never give the answer. Give the *intuition* or a *scaffolding step*.
          3. Format: Use Bold for mathematical operators. Use Markdown code blocks for formulas.
          4. TONE: Professional, minimalist, helpful.`,
          thinkingConfig: { thinkingBudget: 0 }
        }
      });
      return response.text;
    } catch (error: any) {
      console.error("Explanation error:", error);
      throw error;
    }
  }

  static async generateVisualization(taskDescription: string, size: ImageSize = '1K') {
    const isHighQuality = size === '2K' || size === '4K';

    // Step 1: The Architect - Generates a descriptive technical prompt.
    // Use a fresh instance for the first call.
    const architectResponse = await this.createAi().models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are an Educational Technical Illustrator. Create a detailed description for a technical schematic based on this problem: "${taskDescription}".
      
      VISUAL SPECIFICATION:
      - CONCEPT: Create a conceptual diagram that illustrates the core mathematical objects (e.g., a dartboard, a geometric shape, a probability tree, or a coin sequence).
      - STYLE: Technical drafting, scientific schematic, high-end textbook illustration.
      - PALETTE: Background is deep charcoal #09090b. Lines are clean off-white or zinc #a1a1aa. Key elements use accent color #5e6ad2.
      - DETAIL: Include labels (A, B, r, x, etc.) if they help define the problem's parameters.
      - VIBE: Professional, architectural, blueprint-like.
      - NO ABSTRACTION: Describe the physical layout clearly (e.g., "A circular dartboard with 10 concentric rings, a bright bullseye at the center, and a single dart pinned to the edge").
      
      Output ONLY the visual description for the image generator. No conversational text.`,
    });

    const detailedPlan = architectResponse.text || taskDescription;

    // High quality check for API key dialog.
    if (isHighQuality) {
      if (typeof window !== 'undefined' && !(window as any).aistudio?.hasSelectedApiKey()) {
        await (window as any).aistudio?.openSelectKey();
      }
    }

    const model = isHighQuality ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image';
    
    try {
      // Re-create instance right before the call to ensure the latest API key from the dialog is used.
      const ai = this.createAi();
      const response = await ai.models.generateContent({
        model: model,
        contents: {
          parts: [{ text: `High-resolution technical schematic: ${detailedPlan}. Architectural blueprint style, charcoal background #09090b, clean lines, sharp edges, professional educational diagram, high contrast.` }]
        },
        config: {
          imageConfig: {
            aspectRatio: "16:9",
            ...(isHighQuality ? { imageSize: size } : {})
          }
        }
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    } catch (error: any) {
      const msg = error.message || "";
      // Reset the key selection state if required.
      if (msg.includes("Requested entity was not found") || msg.includes("403")) {
        if (typeof window !== 'undefined' && (window as any).aistudio?.openSelectKey) {
          await (window as any).aistudio.openSelectKey();
        }
      }
      throw error;
    }
    return null;
  }
}
