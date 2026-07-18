import { MIN_FINAL_PRIMARY_COMPARISONS } from "@/lib/study/config";
import type { AggregateStudyResults } from "@/lib/study/schemas";

export const SYNTHETIC_RESULTS_WATERMARK =
  "SYNTHETIC PREVIEW — NOT STUDY RESULTS";

export function assertResultsGraphicAllowed(
  results: Pick<
    AggregateStudyResults,
    "participantCount" | "primaryBaselineComparisonCount"
  >,
  preview: boolean,
) {
  if (preview) return;
  if (
    results.participantCount === 0 ||
    results.primaryBaselineComparisonCount < MIN_FINAL_PRIMARY_COMPARISONS
  ) {
    throw new Error(
      `Refusing to create public/results.svg before ${MIN_FINAL_PRIMARY_COMPARISONS} valid real primary comparisons exist.`,
    );
  }
}
