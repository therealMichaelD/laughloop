import { LaughLoopClient } from "@/components/LaughLoopClient";
import { getGemmaModel } from "@/lib/server/gemma";
import { listGoldenCaseCatalog } from "@/lib/server/golden-cases";
import { AGGREGATE_RESULTS } from "@/lib/server/study-data";
import { MIN_FINAL_PRIMARY_COMPARISONS } from "@/lib/study/config";

export default function Home() {
  const primaryComparisonCount =
    AGGREGATE_RESULTS.primaryBaselineComparisonCount;
  const studyEvidence = {
    participantCount: AGGREGATE_RESULTS.participantCount,
    primaryComparisonCount,
    minimumPrimaryComparisons: MIN_FINAL_PRIMARY_COMPARISONS,
    winRateExcludingTies:
      AGGREGATE_RESULTS.laughLoopWinRateExcludingTies,
    thresholdMet:
      AGGREGATE_RESULTS.collectionStatus === "threshold_met" &&
      primaryComparisonCount >= MIN_FINAL_PRIMARY_COMPARISONS,
  };

  return (
    <LaughLoopClient
      model={getGemmaModel()}
      initialMode={process.env.DEMO_MODE === "true" ? "demo" : "live"}
      goldenCases={listGoldenCaseCatalog()}
      studyEvidence={studyEvidence}
    />
  );
}
