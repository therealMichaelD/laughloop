import { describe, expect, it } from "vitest";

import { StudyEvidenceCard } from "@/components/StudyEvidenceCard";

describe("home study evidence claim gate", () => {
  it("renders no claim before 60 primary comparisons", () => {
    expect(
      StudyEvidenceCard({
        evidence: {
          participantCount: 0,
          primaryComparisonCount: 0,
          minimumPrimaryComparisons: 60,
          winRateExcludingTies: null,
          thresholdMet: false,
        },
      }),
    ).toBeNull();
  });

  it("renders only after the server-derived threshold and rate are present", () => {
    expect(
      StudyEvidenceCard({
        evidence: {
          participantCount: 10,
          primaryComparisonCount: 60,
          minimumPrimaryComparisons: 60,
          winRateExcludingTies: 0.63,
          thresholdMet: true,
        },
      }),
    ).not.toBeNull();
  });
});
