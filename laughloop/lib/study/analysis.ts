import {
  AggregateStudyResultsSchema,
  OrderStabilitySchema,
  StudyKeySchema,
  StudyManifestSchema,
  StudyResponseExportSchema,
  type AggregateStudyResults,
  type OrderStability,
  type PairwiseResponse,
  type StudyKey,
  type StudyManifest,
  type StudyResponseExport,
  type StudySource,
} from "@/lib/study/schemas";
import { MIN_FINAL_PRIMARY_COMPARISONS } from "@/lib/study/config";

export type RawStudyFile = { filename: string; data: unknown };
export type ImportedResponse = {
  anonymousParticipantId: string;
  response: PairwiseResponse;
};

export type StudyImportResult = {
  exports: StudyResponseExport[];
  responses: ImportedResponse[];
  exclusions: Array<{ reason: string; count: number }>;
};

function increment(counts: Map<string, number>, reason: string, count = 1) {
  counts.set(reason, (counts.get(reason) ?? 0) + count);
}

function sameResponse(left: PairwiseResponse, right: PairwiseResponse) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function importStudyResponses(input: {
  files: RawStudyFile[];
  studyVersion: string;
  studyKey: StudyKey;
}): StudyImportResult {
  const key = StudyKeySchema.parse(input.studyKey);
  const keyByTrial = new Map(key.trials.map((trial) => [trial.trialId, trial]));
  const exclusions = new Map<string, number>();
  const validExports: StudyResponseExport[] = [];

  for (const file of [...input.files].sort((left, right) =>
    left.filename.localeCompare(right.filename),
  )) {
    const parsed = StudyResponseExportSchema.safeParse(file.data);
    if (!parsed.success) {
      increment(exclusions, "invalid_export");
      continue;
    }
    if (parsed.data.studyVersion !== input.studyVersion) {
      increment(exclusions, "wrong_study_version");
      continue;
    }
    if (parsed.data.dataProvenance !== "human") {
      increment(exclusions, "synthetic_preview");
      continue;
    }
    validExports.push(parsed.data);
  }

  const responseIds = new Set<string>();
  const byParticipantTrial = new Map<string, ImportedResponse>();
  for (const exported of validExports) {
    for (const response of exported.responses) {
      const trial = keyByTrial.get(response.trialId);
      if (!trial) {
        increment(exclusions, "unknown_trial");
        continue;
      }
      const expectedCandidates = new Set(
        trial.candidates.map(({ publicCandidateId }) => publicCandidateId),
      );
      if (
        !expectedCandidates.has(response.shownLeftCandidateId) ||
        !expectedCandidates.has(response.shownRightCandidateId)
      ) {
        increment(exclusions, "candidate_not_in_trial");
        continue;
      }
      if (responseIds.has(response.responseId)) {
        increment(exclusions, "duplicate_response_id");
        continue;
      }
      responseIds.add(response.responseId);

      const identity = `${exported.anonymousParticipantId}:${response.trialId}`;
      const previous = byParticipantTrial.get(identity);
      const current = {
        anonymousParticipantId: exported.anonymousParticipantId,
        response,
      };
      if (!previous) {
        byParticipantTrial.set(identity, current);
        continue;
      }
      if (sameResponse(previous.response, response)) {
        increment(exclusions, "exact_duplicate");
        continue;
      }
      increment(exclusions, "conflicting_duplicate");
      if (response.answeredAt > previous.response.answeredAt) {
        byParticipantTrial.set(identity, current);
      }
    }
  }

  return {
    exports: validExports,
    responses: [...byParticipantTrial.values()],
    exclusions: [...exclusions.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([reason, count]) => ({ reason, count })),
  };
}

function selectedCandidateId(
  response: PairwiseResponse,
  choice: "left" | "right" | "tie",
) {
  if (choice === "tie") return null;
  return choice === "left"
    ? response.shownLeftCandidateId
    : response.shownRightCandidateId;
}

function mean(values: number[]) {
  return values.length === 0
    ? null
    : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function median(values: number[]) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function round(value: number | null, precision = 3) {
  if (value === null) return null;
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

type ScoredRating = {
  premiseId: string;
  audienceId: string;
  modelScore: number;
  humanRating: number;
};

function calibrationDecision(scoredRatings: ScoredRating[]) {
  const audiences = new Set(scoredRatings.map(({ audienceId }) => audienceId));
  const premises = [...new Set(scoredRatings.map(({ premiseId }) => premiseId))].sort();
  if (scoredRatings.length < 60 || audiences.size < 3 || premises.length < 4) {
    return {
      status: "insufficient_data" as const,
      reason:
        "Not enough comparable human outcomes with model scores for held-out calibration (requires 60 scored ratings, three audiences, and four premises).",
    };
  }

  const holdoutPremises = new Set(
    premises.filter((_, index) => index % 5 === 0),
  );
  const training = scoredRatings.filter(
    ({ premiseId }) => !holdoutPremises.has(premiseId),
  );
  const holdout = scoredRatings.filter(({ premiseId }) =>
    holdoutPremises.has(premiseId),
  );
  if (training.length < 30 || holdout.length < 10) {
    return {
      status: "insufficient_data" as const,
      reason: "The premise-grouped holdout split is too small for a calibration decision.",
    };
  }

  const xMean = mean(training.map(({ modelScore }) => modelScore)) ?? 0;
  const yMean = mean(training.map(({ humanRating }) => humanRating)) ?? 0;
  const numerator = training.reduce(
    (sum, row) =>
      sum + (row.modelScore - xMean) * (row.humanRating - yMean),
    0,
  );
  const denominator = training.reduce(
    (sum, row) => sum + (row.modelScore - xMean) ** 2,
    0,
  );
  const slope = denominator === 0 ? 0 : numerator / denominator;
  const intercept = yMean - slope * xMean;
  const mae = (predict: (score: number) => number) =>
    holdout.reduce(
      (sum, row) => sum + Math.abs(predict(row.modelScore) - row.humanRating),
      0,
    ) / holdout.length;
  const baselineValue = mae((score) => 1 + (score / 100) * 4);
  const candidateValue = mae((score) =>
    Math.max(1, Math.min(5, intercept + slope * score)),
  );
  const accepted = candidateValue + 0.05 < baselineValue;

  return {
    status: accepted ? ("accepted" as const) : ("rejected" as const),
    reason: accepted
      ? "A simple linear calibration improved premise-held-out mean absolute rating error; product integration still requires a separately versioned review."
      : "A simple linear calibration did not materially improve premise-held-out mean absolute rating error, so visible scoring remains unchanged.",
    heldOutMetric: "mean_absolute_fit_rating_error",
    baselineValue: round(baselineValue, 4) ?? baselineValue,
    candidateValue: round(candidateValue, 4) ?? candidateValue,
  };
}

export function analyzeStudyResponses(input: {
  manifest: StudyManifest;
  studyKey: StudyKey;
  imported: StudyImportResult;
  orderStability: OrderStability;
  generatedAt?: string;
}): AggregateStudyResults {
  const manifest = StudyManifestSchema.parse(input.manifest);
  const key = StudyKeySchema.parse(input.studyKey);
  const orderStability = OrderStabilitySchema.parse(input.orderStability);
  const keyByTrial = new Map(key.trials.map((trial) => [trial.trialId, trial]));
  const manifestByTrial = new Map(
    manifest.trials.map((trial) => [trial.trialId, trial]),
  );

  let laughLoopWins = 0;
  let baselineWins = 0;
  let ties = 0;
  let predictorAgreements = 0;
  let predictorDisagreements = 0;
  let predictorTies = 0;
  let predictorValidationCount = 0;
  const fitDifferences: number[] = [];
  const originality = { laughLoopWins: 0, baselineWins: 0, ties: 0 };
  const byAudience = new Map<
    string,
    { comparisons: number; laughLoopWins: number; baselineWins: number; ties: number }
  >();
  const byParticipant = new Map<string, { wins: number; losses: number; comparisons: number }>();
  const scoredRatings: ScoredRating[] = [];

  for (const importedResponse of input.imported.responses) {
    const { response, anonymousParticipantId } = importedResponse;
    const trialKey = keyByTrial.get(response.trialId);
    const manifestTrial = manifestByTrial.get(response.trialId);
    if (!trialKey || !manifestTrial) continue;
    const sourceByPublicId = new Map(
      trialKey.candidates.map((candidate) => [candidate.publicCandidateId, candidate]),
    );
    const preferenceId = selectedCandidateId(response, response.preference);

    if (trialKey.comparisonKind === "baseline") {
      const audienceResult = byAudience.get(trialKey.audienceId) ?? {
        comparisons: 0,
        laughLoopWins: 0,
        baselineWins: 0,
        ties: 0,
      };
      audienceResult.comparisons += 1;
      const participant = byParticipant.get(anonymousParticipantId) ?? {
        wins: 0,
        losses: 0,
        comparisons: 0,
      };
      participant.comparisons += 1;
      const preferenceSource = preferenceId
        ? sourceByPublicId.get(preferenceId)?.source
        : null;
      if (preferenceSource === "laughloop") {
        laughLoopWins += 1;
        audienceResult.laughLoopWins += 1;
        participant.wins += 1;
      } else if (preferenceSource === "generic_baseline") {
        baselineWins += 1;
        audienceResult.baselineWins += 1;
        participant.losses += 1;
      } else {
        ties += 1;
        audienceResult.ties += 1;
      }
      byAudience.set(trialKey.audienceId, audienceResult);
      byParticipant.set(anonymousParticipantId, participant);

      const left = sourceByPublicId.get(response.shownLeftCandidateId);
      const right = sourceByPublicId.get(response.shownRightCandidateId);
      if (left && right) {
        const laughLoopRating =
          left.source === "laughloop"
            ? response.leftFitRating
            : response.rightFitRating;
        const baselineRating =
          left.source === "generic_baseline"
            ? response.leftFitRating
            : response.rightFitRating;
        fitDifferences.push(laughLoopRating - baselineRating);
      }

      const originalityId = selectedCandidateId(
        response,
        response.originalityChoice,
      );
      const originalitySource = originalityId
        ? sourceByPublicId.get(originalityId)?.source
        : null;
      if (originalitySource === "laughloop") originality.laughLoopWins += 1;
      else if (originalitySource === "generic_baseline") originality.baselineWins += 1;
      else originality.ties += 1;
    } else {
      predictorValidationCount += 1;
      const left = sourceByPublicId.get(response.shownLeftCandidateId);
      const right = sourceByPublicId.get(response.shownRightCandidateId);
      if (left?.estimatedFit !== undefined) {
        scoredRatings.push({
          premiseId: manifestTrial.premiseId,
          audienceId: manifestTrial.audienceId,
          modelScore: left.estimatedFit,
          humanRating: response.leftFitRating,
        });
      }
      if (right?.estimatedFit !== undefined) {
        scoredRatings.push({
          premiseId: manifestTrial.premiseId,
          audienceId: manifestTrial.audienceId,
          modelScore: right.estimatedFit,
          humanRating: response.rightFitRating,
        });
      }
      if (!preferenceId) {
        predictorTies += 1;
      } else {
        const preferred = sourceByPublicId.get(preferenceId);
        const higherRanked = [...trialKey.candidates]
          .filter(({ predictedRank }) => predictedRank !== undefined)
          .sort((leftCandidate, rightCandidate) =>
            (leftCandidate.predictedRank ?? 4) -
            (rightCandidate.predictedRank ?? 4),
          )[0];
        if (preferred?.publicCandidateId === higherRanked?.publicCandidateId) {
          predictorAgreements += 1;
        } else {
          predictorDisagreements += 1;
        }
      }
    }
  }

  const nonTiePrimary = laughLoopWins + baselineWins;
  const nonTiePredictor = predictorAgreements + predictorDisagreements;
  const primaryCount = laughLoopWins + baselineWins + ties;
  const generatedAt = input.generatedAt ?? new Date().toISOString();

  return AggregateStudyResultsSchema.parse({
    schemaVersion: 1,
    studyVersion: manifest.studyVersion,
    generatedAt,
    collectionStatus:
      primaryCount >= MIN_FINAL_PRIMARY_COMPARISONS
        ? "threshold_met"
        : primaryCount > 0
          ? "in_progress"
          : "not_started",
    participantCount: new Set(
      input.imported.responses.map(({ anonymousParticipantId }) =>
        anonymousParticipantId,
      ),
    ).size,
    validResponseCount: input.imported.responses.length,
    primaryBaselineComparisonCount: primaryCount,
    predictorValidationCount,
    laughLoopWins,
    baselineWins,
    ties,
    laughLoopWinRateExcludingTies:
      nonTiePrimary === 0 ? null : round(laughLoopWins / nonTiePrimary),
    meanAudienceFitDifference: round(mean(fitDifferences)),
    medianAudienceFitDifference: round(median(fitDifferences)),
    fitDifferenceCounts: {
      positive: fitDifferences.filter((value) => value > 0).length,
      zero: fitDifferences.filter((value) => value === 0).length,
      negative: fitDifferences.filter((value) => value < 0).length,
    },
    originality,
    predictorAgreement: {
      comparisons: predictorValidationCount,
      agreements: predictorAgreements,
      disagreements: predictorDisagreements,
      ties: predictorTies,
      agreementRate:
        nonTiePredictor === 0
          ? null
          : round(predictorAgreements / nonTiePredictor),
    },
    orderStability: {
      evaluatedSets: orderStability.evaluatedSets,
      topChoiceMatches: orderStability.topChoiceMatches,
      topChoiceAgreementRate: orderStability.topChoiceAgreementRate,
      pairwiseOrderAgreementRate: orderStability.pairwiseOrderAgreementRate,
    },
    calibrationDecision: calibrationDecision(scoredRatings),
    byAudience: [...byAudience.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([audienceId, result]) => ({ audienceId, ...result })),
    participantSensitivity: [...byParticipant.values()].map((participant) => ({
      comparisons: participant.comparisons,
      laughLoopWinShareExcludingTies:
        participant.wins + participant.losses === 0
          ? null
          : round(participant.wins / (participant.wins + participant.losses)),
    })),
    exclusions: input.imported.exclusions,
  });
}

export function sourceForChoice(
  response: PairwiseResponse,
  choice: "left" | "right" | "tie",
  studyKey: StudyKey,
): StudySource | null {
  const trial = studyKey.trials.find(({ trialId: id }) => id === response.trialId);
  const candidateId = selectedCandidateId(response, choice);
  if (!trial || !candidateId) return null;
  return (
    trial.candidates.find(
      ({ publicCandidateId }) => publicCandidateId === candidateId,
    )?.source ?? null
  );
}
