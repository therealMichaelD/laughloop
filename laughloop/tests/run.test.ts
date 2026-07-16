import { describe, expect, it } from "vitest";

import { AUDIENCE_PRESETS } from "@/lib/audience";
import {
  canCompareRuns,
  replaceRun,
  shouldKeepComparison,
  type AudienceRun,
} from "@/lib/run";

function run(id: string, audienceId: "nyc-tech-meetup" | "family-dinner") {
  const audience = AUDIENCE_PRESETS[audienceId];
  return {
    runId: id,
    premise: "Same premise",
    audience,
    selection: { kind: "preset", presetId: audienceId },
    source: "live",
    model: "gemma",
    status: "ready",
    candidates: [],
    evaluations: [],
  } satisfies AudienceRun;
}

describe("two-room run state", () => {
  it("replaces one slot without mutating the other", () => {
    const primary = run("a", "nyc-tech-meetup");
    const comparison = run("b", "family-dinner");
    const pair = replaceRun({ primary }, "comparison", comparison);
    expect(pair.primary).toBe(primary);
    expect(pair.comparison).toBe(comparison);

    const nextComparison = { ...comparison, runId: "c" };
    const replaced = replaceRun(pair, "comparison", nextComparison);
    expect(replaced.primary).toBe(primary);
    expect(replaced.comparison?.runId).toBe("c");
    expect(replaced.primary?.premise).toBe(replaced.comparison?.premise);
  });

  it("rejects a stale Room B after Room A changes premise", () => {
    const primary = run("a", "nyc-tech-meetup");
    const comparison = run("b", "family-dinner");
    expect(canCompareRuns(primary, comparison)).toBe(true);
    expect(shouldKeepComparison(primary, comparison)).toBe(true);

    const changedPrimary = { ...primary, premise: "A new premise" };
    expect(shouldKeepComparison(changedPrimary, comparison)).toBe(false);
    expect(canCompareRuns(changedPrimary, comparison)).toBe(false);
  });

  it("does not compare the same audience on both sides", () => {
    const primary = run("a", "nyc-tech-meetup");
    const duplicateRoom = { ...primary, runId: "b" };
    expect(shouldKeepComparison(primary, duplicateRoom)).toBe(false);
    expect(canCompareRuns(primary, duplicateRoom)).toBe(false);
  });
});
