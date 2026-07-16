import type { AudienceProfile, JokeCandidate } from "@/lib/schemas";
import { PIPELINE_SETTINGS } from "@/lib/pipeline-config";
import {
  CandidateEvaluationSchema,
  RawEvaluatorOutputSchema,
} from "@/lib/schemas";
import { blindAndShuffleCandidates } from "@/lib/server/blinding";
import { generateJsonText } from "@/lib/server/gemma";
import {
  buildEvaluatorPrompt,
  EVALUATOR_SYSTEM_INSTRUCTION,
} from "@/lib/server/prompts";
import {
  calculateRankings,
  validateEvaluatorCoverage,
} from "@/lib/server/scoring";
import { generateValidatedJson } from "@/lib/server/validated-generation";

export async function evaluateCandidates(
  premise: string,
  audience: AudienceProfile,
  candidates: JokeCandidate[],
) {
  const { blinded, idMap } = blindAndShuffleCandidates(candidates);
  const expectedIds = blinded.map(({ candidateId }) => candidateId);

  const output = await generateValidatedJson({
    generate: (prompt) =>
      generateJsonText({
        systemInstruction: EVALUATOR_SYSTEM_INSTRUCTION,
        prompt,
        temperature: PIPELINE_SETTINGS.evaluator.temperature,
        maxOutputTokens: PIPELINE_SETTINGS.evaluator.maxOutputTokens,
      }),
    prompt: buildEvaluatorPrompt(premise, audience, blinded),
    schema: RawEvaluatorOutputSchema,
    validate: (value) => validateEvaluatorCoverage(value, expectedIds),
  });

  return calculateRankings(output, idMap, audience).map((evaluation) =>
    CandidateEvaluationSchema.parse(evaluation),
  );
}
