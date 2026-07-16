import type {
  AudienceProfile,
  AudienceSelection,
  CandidateEvaluation,
  JokeCandidate,
} from "@/lib/schemas";

export type RunStatus =
  | "evaluating"
  | "ready"
  | "evaluation_error";

export type RunSource = "live" | "session_cache" | "golden_demo";
export type RunSlot = "primary" | "comparison";

export type AudienceRun = {
  runId: string;
  premise: string;
  audience: AudienceProfile;
  selection: AudienceSelection;
  source: RunSource;
  model: string;
  status: RunStatus;
  candidates: JokeCandidate[];
  evaluations: CandidateEvaluation[];
  evaluationError?: string;
};

export type RunPair = {
  primary?: AudienceRun;
  comparison?: AudienceRun;
};

export function replaceRun(
  pair: RunPair,
  slot: RunSlot,
  run: AudienceRun | undefined,
): RunPair {
  return { ...pair, [slot]: run };
}

export function winnerForRun(run: AudienceRun) {
  const evaluation = run.evaluations.find(({ finalRank }) => finalRank === 1);
  const candidate = run.candidates.find(
    ({ id }) => id === evaluation?.candidateId,
  );
  return evaluation && candidate ? { evaluation, candidate } : undefined;
}

export function canCompareRuns(
  primary: AudienceRun | undefined,
  comparison: AudienceRun | undefined,
) {
  return Boolean(
    primary?.status === "ready" &&
      comparison?.status === "ready" &&
      primary.premise === comparison.premise &&
      JSON.stringify(primary.audience) !== JSON.stringify(comparison.audience),
  );
}

export function shouldKeepComparison(
  nextPrimary: AudienceRun,
  comparison: AudienceRun | undefined,
) {
  return Boolean(
    comparison &&
      comparison.premise === nextPrimary.premise &&
      JSON.stringify(comparison.audience) !==
        JSON.stringify(nextPrimary.audience),
  );
}
