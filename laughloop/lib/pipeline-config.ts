export const DEFAULT_MODEL_ID = "gemma-4-26b-a4b-it";

export const PROMPT_VERSIONS = {
  writer: "writer-v1",
  evaluator: "evaluator-v2-audience-general",
  rewriter: "rewriter-v1",
} as const;

export const PIPELINE_SETTINGS = {
  writer: { temperature: 0.9, topP: 0.9, maxOutputTokens: 2_400 },
  evaluator: { temperature: 0.2, topP: 0.9, maxOutputTokens: 5_400 },
  rewriter: { temperature: 0.65, topP: 0.9, maxOutputTokens: 1_400 },
} as const;
