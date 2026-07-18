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
import type { BlindedCandidate } from "@/lib/server/blinding";
import {
  calculateRankings,
  validateEvaluatorCoverage,
} from "@/lib/server/scoring";
import { generateValidatedJson } from "@/lib/server/validated-generation";

async function evaluatePreparedCandidates(
  premise: string,
  audience: AudienceProfile,
  blinded: BlindedCandidate[],
  idMap: Map<string, string>,
) {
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

export async function evaluateCandidates(
  premise: string,
  audience: AudienceProfile,
  candidates: JokeCandidate[],
) {
  const { blinded, idMap } = blindAndShuffleCandidates(candidates);
  return evaluatePreparedCandidates(premise, audience, blinded, idMap);
}

export async function evaluateBlindedCandidatesForInternalStudy(
  premise: string,
  audience: AudienceProfile,
  blinded: BlindedCandidate[],
  idMap: Map<string, string>,
) {
  return evaluatePreparedCandidates(premise, audience, blinded, idMap);
}
