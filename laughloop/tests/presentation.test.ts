import { describe, expect, it } from "vitest";

import {
  diffWords,
  estimatedFitLabel,
  estimatedSpeakingSeconds,
  feedbackVariantForRewrite,
  panelAgreementLabel,
  reviewedReplayOperation,
  signedDelta,
  wordCount,
} from "@/lib/client/presentation";
import type { CandidateEvaluation } from "@/lib/schemas";

function evaluation(revisionAdvice: string): CandidateEvaluation {
  return {
    candidateId: "joke-00000000-0000-4000-8000-000000000001",
    overallScore: 88,
    finalRank: 1,
    fitMedian: 5,
    disagreement: 0.5,
    disagreementLabel: "low",
    confidence: "high",
    aggregatedRisk: "low",
    whyItMayWork: "The room recognizes the reference.",
    whyItMayFail: "The reference is contextual.",
    revisionAdvice,
    panelVotes: [
      {
        candidateId: "joke-00000000-0000-4000-8000-000000000001",
        panelistId: "one",
        panelistPerspective: "One viewpoint",
        audienceFit: 5,
        surprise: 4,
        clarity: 5,
        originality: 4,
        voiceAlignment: 5,
        timing: 5,
        risk: "low",
        reasoning: "Clear and concise.",
        improvement: "Keep the turn.",
      },
      {
        candidateId: "joke-00000000-0000-4000-8000-000000000001",
        panelistId: "two",
        panelistPerspective: "Second viewpoint",
        audienceFit: 4,
        surprise: 4,
        clarity: 5,
        originality: 4,
        voiceAlignment: 4,
        timing: 5,
        risk: "low",
        reasoning: "Broadly legible.",
        improvement: "Keep it short.",
      },
      {
        candidateId: "joke-00000000-0000-4000-8000-000000000001",
        panelistId: "three",
        panelistPerspective: "Third viewpoint",
        audienceFit: 5,
        surprise: 5,
        clarity: 5,
        originality: 5,
        voiceAlignment: 5,
        timing: 4,
        risk: "low",
        reasoning: "Strong room match.",
        improvement: "Add specificity.",
      },
    ],
  };
}

describe("qualitative presentation", () => {
  it("turns internal fit and disagreement into honest language", () => {
    expect(estimatedFitLabel(5)).toBe("Strong fit");
    expect(estimatedFitLabel(4)).toBe("Promising fit");
    expect(estimatedFitLabel(3)).toBe("Mixed fit");
    expect(estimatedFitLabel(2)).toBe("Limited fit");
    expect(panelAgreementLabel("low")).toBe("Strong panel agreement");
    expect(panelAgreementLabel("high")).toBe("Low panel agreement");
  });

  it("limits a reviewed replay to its advice-matched cached operation", () => {
    expect(
      reviewedReplayOperation(
        evaluation("Name one hyper-specific fake metric for the final beat."),
      ),
    ).toBe("add_specificity");
    expect(
      reviewedReplayOperation(
        evaluation("Trim the setup to one recognizable wrong-turn detail."),
      ),
    ).toBe("shorten_setup");
    expect(
      reviewedReplayOperation(
        evaluation("Add a short tag naming the imaginary accent."),
      ),
    ).toBe("add_tag");
  });
});

describe("rewrite comparison helpers", () => {
  it("highlights additions and removals without losing punctuation", () => {
    const diff = diffWords("A long setup, then a turn.", "A setup, then a sharp turn.");
    expect(diff.originalParts.map(({ value }) => value).join("")).toBe(
      "A long setup, then a turn.",
    );
    expect(diff.revisedParts.map(({ value }) => value).join("")).toBe(
      "A setup, then a sharp turn.",
    );
    expect(diff.originalParts.some(({ kind }) => kind === "removed")).toBe(true);
    expect(diff.revisedParts.some(({ kind }) => kind === "added")).toBe(true);
  });

  it("reports compact word and speaking-time deltas", () => {
    expect(wordCount("One, two—three.")).toBe(3);
    expect(estimatedSpeakingSeconds("one two three four five")).toBe(2);
    expect(signedDelta(-3)).toBe("−3");
    expect(signedDelta(2)).toBe("+2");
    expect(signedDelta(0)).toBe("no change");
  });
});

describe("feedback version selection", () => {
  it("selects a new rewrite automatically without overriding a later choice", () => {
    expect(
      feedbackVariantForRewrite(
        { variant: "original", rewriteText: undefined },
        "new rewrite",
      ),
    ).toBe("rewritten");
    expect(
      feedbackVariantForRewrite(
        { variant: "original", rewriteText: "new rewrite" },
        "new rewrite",
      ),
    ).toBe("original");
    expect(
      feedbackVariantForRewrite(
        { variant: "rewritten", rewriteText: "old" },
        undefined,
      ),
    ).toBe("original");
  });
});
