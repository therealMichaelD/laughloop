import type { AggregateStudyResults, StudyManifest } from "@/lib/study/schemas";

function valueOrPending(value: number | null, suffix = "") {
  return value === null ? "Not available" : `${value}${suffix}`;
}

function percent(value: number | null) {
  return value === null ? "Not available" : `${(value * 100).toFixed(1)}%`;
}

export function buildDay3ResultsDocument(
  manifest: StudyManifest,
  results: AggregateStudyResults,
) {
  const status =
    results.collectionStatus === "threshold_met"
      ? "Evidence threshold met"
      : results.collectionStatus === "in_progress"
        ? "Study in progress"
        : "Study not started";
  const audienceRows = results.byAudience.length
    ? results.byAudience
        .map(
          (row) =>
            `| ${row.audienceId} | ${row.comparisons} | ${row.laughLoopWins} | ${row.baselineWins} | ${row.ties} |`,
        )
        .join("\n")
    : "| No real responses imported | 0 | 0 | 0 | 0 |";
  const exclusions = results.exclusions.length
    ? results.exclusions.map(({ reason, count }) => `- ${reason}: ${count}`).join("\n")
    : "- None recorded.";

  return `# LaughLoop Day 3 Results

> Status: **${status}**
> Study version: \`${manifest.studyVersion}\`
> Generated: ${results.generatedAt}

## Feature freeze

- Day 2 baseline verified on July 16, 2026 with lint, 46 unit tests, and a production build.
- Primary model remains \`${manifest.model}\`.
- Writer, evaluator, and rewriter prompt versions remain recorded in \`lib/pipeline-config.ts\`.
- The Day 3 scope is limited to study, analysis, evidence, and demo-critical reliability work.

## Actual collected sample

- Participants: **${results.participantCount}**
- Valid responses across all trial kinds: **${results.validResponseCount}**
- Primary baseline comparisons: **${results.primaryBaselineComparisonCount}**
- Predictor-validation comparisons: **${results.predictorValidationCount}**

${results.primaryBaselineComparisonCount === 0 ? "No real participant exports have been imported. No study-effect claim is made." : "Counts below are descriptive of this small anonymous convenience sample."}

## Primary result

- LaughLoop wins: **${results.laughLoopWins}**
- Generic-baseline wins: **${results.baselineWins}**
- Ties: **${results.ties}**
- LaughLoop win rate excluding ties: **${percent(results.laughLoopWinRateExcludingTies)}**

The primary rate excludes ties from the denominator while reporting them separately.

## Secondary results

- Mean paired audience-fit rating difference (LaughLoop − baseline): **${valueOrPending(results.meanAudienceFitDifference)}**
- Median paired rating difference: **${valueOrPending(results.medianAudienceFitDifference)}**
- Positive / zero / negative paired differences: **${results.fitDifferenceCounts.positive} / ${results.fitDifferenceCounts.zero} / ${results.fitDifferenceCounts.negative}**
- Originality choices — LaughLoop / baseline / tie: **${results.originality.laughLoopWins} / ${results.originality.baselineWins} / ${results.originality.ties}**
- Human agreement with panel ordering, excluding ties: **${percent(results.predictorAgreement.agreementRate)}** (${results.predictorAgreement.agreements} agreements, ${results.predictorAgreement.disagreements} disagreements, ${results.predictorAgreement.ties} ties)

## By audience

| Audience | Comparisons | LaughLoop wins | Baseline wins | Ties |
|---|---:|---:|---:|---:|
${audienceRows}

Small per-audience groups are exploratory.

## Evaluator order stability

- Evaluated candidate sets: **${results.orderStability.evaluatedSets}**
- Matching top choices: **${results.orderStability.topChoiceMatches}**
- Top-choice agreement: **${percent(results.orderStability.topChoiceAgreementRate)}**
- Pairwise-order agreement: **${percent(results.orderStability.pairwiseOrderAgreementRate)}**

## Calibration decision

**${results.calibrationDecision.status}** — ${results.calibrationDecision.reason}

${results.calibrationDecision.heldOutMetric ? `Held-out metric: \`${results.calibrationDecision.heldOutMetric}\`; baseline ${results.calibrationDecision.baselineValue}, candidate ${results.calibrationDecision.candidateValue}.` : "No calibration layer is loaded into the product."}

## Exclusions

${exclusions}

## Limitations

- This is a small convenience sample and cannot establish universal humor preference.
- Participants judge predicted fit for described rooms; the study does not measure live laughter.
- Gemma participates in generation and evaluation; human judgments are the external comparison, not proof of objective funniness.
- Repeated responses from one participant are not treated as fully independent evidence.
- Optional comments remain private raw data and are absent from this document.

## Reproduce

From \`laughloop/\`:

\`\`\`bash
npm run study:validate
npm run study:analyze
npm run study:graphic
\`\`\`

The final graphic command refuses to generate \`public/results.svg\` until at least 60 valid real primary comparisons exist. Use \`npm run study:graphic -- --preview\` only for a visibly watermarked layout preview.
`;
}
