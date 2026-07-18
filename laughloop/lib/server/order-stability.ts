import "server-only";

import { randomBytes } from "node:crypto";

import type {
  AudienceProfile,
  CandidateEvaluation,
  JokeCandidate,
} from "@/lib/schemas";
import { evaluateBlindedCandidatesForInternalStudy } from "@/lib/server/evaluator";

export async function evaluateControlledPermutation(input: {
  premise: string;
  audience: AudienceProfile;
  candidates: [JokeCandidate, JokeCandidate, JokeCandidate];
  permutation: [number, number, number];
}) {
  if (new Set(input.permutation).size !== 3) {
    throw new Error("A controlled permutation must contain 0, 1, and 2 once.");
  }
  const idMap = new Map<string, string>();
  const blinded = input.permutation.map((candidateIndex) => {
    const candidate = input.candidates[candidateIndex];
    const candidateId = `candidate-${randomBytes(8).toString("hex")}`;
    idMap.set(candidateId, candidate.id);
    return { candidateId, jokeText: candidate.jokeText };
  });
  return evaluateBlindedCandidatesForInternalStudy(
    input.premise,
    input.audience,
    blinded,
    idMap,
  ) as Promise<CandidateEvaluation[]>;
}
