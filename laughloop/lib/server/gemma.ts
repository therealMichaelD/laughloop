import "server-only";

import { GoogleGenAI, ThinkingLevel } from "@google/genai";

import { DEFAULT_MODEL_ID } from "@/lib/pipeline-config";
import { AppError, providerError } from "@/lib/server/errors";

export const DEFAULT_GEMMA_MODEL = DEFAULT_MODEL_ID;
const MODEL_TIMEOUT_MS = 45_000;

export function getGemmaModel() {
  return process.env.GEMMA_MODEL?.trim() || DEFAULT_GEMMA_MODEL;
}

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError(
      "MODEL_NOT_CONFIGURED",
      503,
      "Gemma is not configured yet. Add GEMINI_API_KEY to .env.local and restart the server.",
      false,
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: MODEL_TIMEOUT_MS },
  });
}

type GenerateJsonTextOptions = {
  systemInstruction: string;
  prompt: string;
  temperature: number;
  maxOutputTokens: number;
};

export async function generateJsonText({
  systemInstruction,
  prompt,
  temperature,
  maxOutputTokens,
}: GenerateJsonTextOptions) {
  try {
    const response = await getClient().models.generateContent({
      model: getGemmaModel(),
      contents: prompt,
      config: {
        systemInstruction,
        temperature,
        topP: 0.9,
        maxOutputTokens,
        responseMimeType: "application/json",
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
      },
    });

    const text = response.text?.trim();
    if (!text) {
      throw new AppError(
        "MODEL_UNAVAILABLE",
        502,
        "Gemma returned an empty response. Please try again.",
        true,
      );
    }
    return text;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw providerError(error);
  }
}
