import { describe, expect, it } from "vitest";

import { NYC_TECH_MEETUP_AUDIENCE } from "@/lib/audience";
import {
  calculateRankings,
  validateEvaluatorCoverage,
} from "@/lib/server/scoring";
import { candidateFixture, evaluatorOutputFixture } from "@/tests/fixtures";

const idMap = new Map([
  ["candidate-a", candidateFixture[0].id],
  ["candidate-b", candidateFixture[1].id],
  ["candidate-c", candidateFixture[2].id],
]);

describe("deterministic audience-fit ranking", () => {
  it("validates that every anonymous candidate receives every vote", () => {
    expect(
      validateEvaluatorCoverage(evaluatorOutputFixture, [...idMap.keys()]),
    ).toEqual([]);
  });

  it("calculates scores, risk, disagreement, confidence, and ranks in code", () => {
    const rankings = calculateRankings(
      evaluatorOutputFixture,
      idMap,
      NYC_TECH_MEETUP_AUDIENCE,
    );

    expect(rankings.map(({ finalRank }) => finalRank)).toEqual([1, 2, 3]);
    expect(rankings.map(({ candidateId }) => candidateId)).toEqual(
      candidateFixture.map(({ id }) => id),
    );
    expect(rankings[0].overallScore).toBeGreaterThan(rankings[1].overallScore);
    expect(rankings[1].overallScore).toBeGreaterThan(rankings[2].overallScore);
    expect(rankings[2].aggregatedRisk).toBe("high");
    expect(rankings.every(({ panelVotes }) => panelVotes.length === 3)).toBe(true);
  });

  it("returns exactly the same ranking for the same votes", () => {
    const first = calculateRankings(
      evaluatorOutputFixture,
      idMap,
      NYC_TECH_MEETUP_AUDIENCE,
    );
    const second = calculateRankings(
      evaluatorOutputFixture,
      idMap,
      NYC_TECH_MEETUP_AUDIENCE,
    );
    expect(second).toEqual(first);
  });

  it("flags unknown or missing evaluator candidate IDs", () => {
    const broken = structuredClone(evaluatorOutputFixture);
    broken.panelists[0].votes[0].candidateId = "candidate-unknown";
    expect(validateEvaluatorCoverage(broken, [...idMap.keys()]).length).toBeGreaterThan(0);
  });
});
