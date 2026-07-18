import { readFile } from "node:fs/promises";
import path from "node:path";

import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

type BaselineModule = typeof import("@/lib/server/baseline");
let baseline: BaselineModule;

beforeAll(async () => {
  baseline = await import("@/lib/server/baseline");
});

describe("fair generic baseline", () => {
  it("serializes only the premise, length limit, and prompt version", () => {
    const prompt = baseline.buildGenericBaselinePrompt("Scheduling takes forever.");
    expect(prompt).toContain("Scheduling takes forever.");
    expect(prompt).not.toMatch(
      /audience|venue|relationship|topicFamiliarity|tonePreferences|edgeTolerance|avoidTopics|finalRank|revisionAdvice|competing/i,
    );
  });

  it("keeps audience context out of the server-only baseline instruction", () => {
    expect(baseline.GENERIC_BASELINE_SYSTEM_INSTRUCTION).toContain(
      "Do not assume a particular audience",
    );
    expect(baseline.GENERIC_BASELINE_SYSTEM_INSTRUCTION).not.toMatch(
      /NYC tech meetup|family dinner|college open mic|corporate all-hands/i,
    );
  });

  it("does not expose the test-only order control through the public evaluator route", async () => {
    const route = await readFile(
      path.join(process.cwd(), "app", "api", "evaluate", "route.ts"),
      "utf8",
    );
    expect(route).not.toMatch(/permutation|controlled|order-stability/i);
  });
});
