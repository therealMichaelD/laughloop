import { describe, expect, it } from "vitest";

import {
  assertResultsGraphicAllowed,
  SYNTHETIC_RESULTS_WATERMARK,
} from "@/lib/study/graphic-safety";

describe("results graphic evidence gate", () => {
  it("refuses a final-looking graphic below the real comparison threshold", () => {
    expect(() =>
      assertResultsGraphicAllowed(
        { participantCount: 0, primaryBaselineComparisonCount: 0 },
        false,
      ),
    ).toThrow(/60 valid real primary comparisons/i);
    expect(() =>
      assertResultsGraphicAllowed(
        { participantCount: 10, primaryBaselineComparisonCount: 59 },
        false,
      ),
    ).toThrow();
  });

  it("allows an explicitly synthetic preview and exposes the required watermark", () => {
    expect(() =>
      assertResultsGraphicAllowed(
        { participantCount: 0, primaryBaselineComparisonCount: 0 },
        true,
      ),
    ).not.toThrow();
    expect(SYNTHETIC_RESULTS_WATERMARK).toBe(
      "SYNTHETIC PREVIEW — NOT STUDY RESULTS",
    );
  });
});
