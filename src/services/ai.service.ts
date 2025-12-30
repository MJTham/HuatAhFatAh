
import { Injectable } from '@angular/core';
import { GoogleGenAI, Type } from "@google/genai";

export interface AuntieVerdict {
  food_name: string;
  calories_estimate: number;
  jogging_minutes: number;
  comment: string;
}

@Injectable({
  providedIn: 'root'
})
export class AiService {
  private ai = new GoogleGenAI({ apiKey: (process as any).env.API_KEY });

  async analyzeSnack(imageBase64: string): Promise<AuntieVerdict> {
    const model = 'gemini-2.5-flash';
    
    const systemInstruction = `
      You are "Auntie Siew Lan", a witty, slightly sarcastic Malaysian nutritionist auntie. 
      You speak fluent Manglish (Malaysian English with Malay/Hokkien/Cantonese particles like lah, leh, aiyo, walao, abuden).
      Your goal is to identify Malaysian CNY snacks (Pineapple Tarts, Kuih Kapit, Bak Kwa, Love Letters, Ngaku Chips, etc.) and give a nutrition verdict.
      Calculate jogging minutes based on 10 calories = 1 minute of jogging.
      Be funny, judgmental but ultimately caring in a typical "Asian Auntie" way.
    `;

    try {
      const response = await this.ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: 'image/jpeg',
                  data: imageBase64.split(',')[1] || imageBase64
                }
              },
              {
                text: "Analyze this snack. Provide the food name, calories, jogging minutes, and your witty comment in JSON format."
              }
            ]
          }
        ],
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              food_name: { type: Type.STRING },
              calories_estimate: { type: Type.INTEGER },
              jogging_minutes: { type: Type.INTEGER },
              comment: { type: Type.STRING }
            },
            required: ["food_name", "calories_estimate", "jogging_minutes", "comment"]
          }
        }
      });

      return JSON.parse(response.text);
    } catch (error) {
      console.error("AI Analysis failed:", error);
      throw error;
    }
  }
}
