import type {
  AudienceProfile,
  CandidateEvaluation,
  PanelVote,
  RawEvaluatorOutput,
  RawPanelVote,
  Risk,
} from "@/lib/schemas";

const METRICS = [
  "audienceFit",
  "surprise",
  "clarity",
  "originality",
  "voiceAlignment",
  "timing",
] as const satisfies readonly (keyof RawPanelVote)[];

const WEIGHTS: Record<(typeof METRICS)[number], number> = {
  audienceFit: 0.3,
  surprise: 0.2,
  clarity: 0.15,
  originality: 0.15,
  voiceAlignment: 0.1,
  timing: 0.1,
};

const RISK_VALUE: Record<Risk, number> = { low: 0, medium: 1, high: 2 };
const VALUE_RISK: Risk[] = ["low", "medium", "high"];
const TOLERANCE_VALUE: Record<AudienceProfile["edgeTolerance"], number> = {
  clean: 0,
  light: 1,
  medium: 2,
  high: 2,
};

function median(values: number[]) {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function round(value: number, precision = 0) {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

export function validateEvaluatorCoverage(
  result: RawEvaluatorOutput,
  expectedCandidateIds: string[],
) {
  const expected = new Set(expectedCandidateIds);
  const issues: string[] = [];

  for (const panelist of result.panelists) {
    const actual = new Set(panelist.votes.map(({ candidateId }) => candidateId));
    if (
      actual.size !== expected.size ||
      [...expected].some((candidateId) => !actual.has(candidateId))
    ) {
      issues.push(`${panelist.panelistId} did not vote once for every candidate.`);
    }
  }

  const summaryIds = new Set(
    result.summaries.map(({ candidateId }) => candidateId),
  );
  if (
    summaryIds.size !== expected.size ||
    [...expected].some((candidateId) => !summaryIds.has(candidateId))
  ) {
    issues.push("Candidate summaries did not cover every anonymous candidate.");
  }

  const unknownIds = [
    ...result.panelists.flatMap(({ votes }) =>
      votes.map(({ candidateId }) => candidateId),
    ),
    ...result.summaries.map(({ candidateId }) => candidateId),
  ].filter((candidateId) => !expected.has(candidateId));
  if (unknownIds.length > 0) issues.push("Evaluator returned an unknown candidate ID.");

  return issues;
}

function riskMedian(votes: RawPanelVote[]) {
  const value = median(votes.map(({ risk }) => RISK_VALUE[risk]));
  return VALUE_RISK[Math.round(value)] ?? "high";
}

function disagreementFor(votes: RawPanelVote[]) {
  const ranges = METRICS.map((metric) => {
    const values = votes.map((vote) => vote[metric] as number);
    return Math.max(...values) - Math.min(...values);
  });
  return round(ranges.reduce((sum, value) => sum + value, 0) / ranges.length, 2);
}

function disagreementLabel(value: number) {
  if (value <= 0.75) return "low" as const;
  if (value <= 1.5) return "medium" as const;
  return "high" as const;
}

export function calculateRankings(
  result: RawEvaluatorOutput,
  idMap: Map<string, string>,
  audience: AudienceProfile,
) {
  const summaries = new Map(
    result.summaries.map((summary) => [summary.candidateId, summary]),
  );

  const unranked = [...idMap.keys()].map((anonymousId) => {
    const originalId = idMap.get(anonymousId);
    const summary = summaries.get(anonymousId);
    if (!originalId || !summary) {
      throw new Error("Evaluator output could not be mapped to a candidate.");
    }

    const votesWithPanelists = result.panelists.map((panelist) => {
      const vote = panelist.votes.find(
        ({ candidateId }) => candidateId === anonymousId,
      );
      if (!vote) throw new Error("A panel vote was missing during aggregation.");
      return { panelist, vote };
    });
    const rawVotes = votesWithPanelists.map(({ vote }) => vote);

    const medians = Object.fromEntries(
      METRICS.map((metric) => [
        metric,
        median(rawVotes.map((vote) => vote[metric] as number)),
      ]),
    ) as Record<(typeof METRICS)[number], number>;

    const weightedOneToFive = METRICS.reduce(
      (score, metric) => score + medians[metric] * WEIGHTS[metric],
      0,
    );
    const normalizedScore = ((weightedOneToFive - 1) / 4) * 100;
    const aggregatedRisk = riskMedian(rawVotes);
    const riskExcess = Math.max(
      0,
      RISK_VALUE[aggregatedRisk] - TOLERANCE_VALUE[audience.edgeTolerance],
    );
    const overallScore = Math.max(
      0,
      Math.min(100, Math.round(normalizedScore - riskExcess * 6)),
    );
    const disagreement = disagreementFor(rawVotes);
    const label = disagreementLabel(disagreement);
    const confidence: CandidateEvaluation["confidence"] =
      label === "low" && aggregatedRisk !== "high"
        ? "high"
        : label === "high" || aggregatedRisk === "high"
          ? "low"
          : "medium";

    const panelVotes: PanelVote[] = votesWithPanelists.map(
      ({ panelist, vote }) => ({
        ...vote,
        candidateId: originalId,
        panelistId: panelist.panelistId,
        panelistPerspective: panelist.perspective,
      }),
    );

    return {
      candidateId: originalId,
      overallScore,
      fitMedian: medians.audienceFit,
      disagreement,
      disagreementLabel: label,
      confidence,
      aggregatedRisk,
      whyItMayWork: summary.whyItMayWork,
      whyItMayFail: summary.whyItMayFail,
      revisionAdvice: summary.revisionAdvice,
      panelVotes,
    };
  });

  return unranked
    .sort(
      (left, right) =>
        right.overallScore - left.overallScore ||
        right.fitMedian - left.fitMedian ||
        left.candidateId.localeCompare(right.candidateId),
    )
    .map(
      (evaluation, index) =>
        ({ ...evaluation, finalRank: index + 1 }) satisfies CandidateEvaluation,
    );
}
