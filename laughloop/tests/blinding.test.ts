import { describe, expect, it } from "vitest";

import { blindAndShuffleCandidates } from "@/lib/server/blinding";
import { candidateFixture } from "@/tests/fixtures";

describe("candidate blinding", () => {
  it("replaces public identities, removes writer metadata, and shuffles", () => {
    const opaqueIds = ["candidate-a", "candidate-b", "candidate-c"];
    let nextId = 0;
    const { blinded, idMap } = blindAndShuffleCandidates(candidateFixture, {
      idFactory: () => opaqueIds[nextId++],
      randomIndex: () => 0,
    });

    expect(blinded.map(({ candidateId }) => candidateId)).toEqual([
      "candidate-b",
      "candidate-c",
      "candidate-a",
    ]);
    expect(idMap.get("candidate-a")).toBe(candidateFixture[0].id);
    for (const candidate of blinded) {
      expect(Object.keys(candidate).sort()).toEqual(["candidateId", "jokeText"]);
    }
    expect(JSON.stringify(blinded)).not.toContain("joke-");
    expect(JSON.stringify(blinded)).not.toContain("rationale");
    expect(JSON.stringify(blinded)).not.toContain("mechanism");
  });

  it("uses fresh opaque identities on consecutive runs", () => {
    const first = blindAndShuffleCandidates(candidateFixture).blinded;
    const second = blindAndShuffleCandidates(candidateFixture).blinded;
    const firstIds = new Set(first.map(({ candidateId }) => candidateId));

    expect(second.every(({ candidateId }) => !firstIds.has(candidateId))).toBe(true);
  });
});
