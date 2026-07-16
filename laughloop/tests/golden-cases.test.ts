import { beforeAll, describe, expect, it, vi } from "vitest";

import { GoldenCaseSchema } from "@/lib/schemas";

vi.mock("server-only", () => ({}));

type GoldenModule = typeof import("@/lib/server/golden-cases");
let golden: GoldenModule;

beforeAll(async () => {
  golden = await import("@/lib/server/golden-cases");
});

describe("golden demo fixtures", () => {
  it("validates four complete two-room scenarios", () => {
    expect(golden.GOLDEN_CASES).toHaveLength(4);
    for (const goldenCase of golden.GOLDEN_CASES) {
      expect(GoldenCaseSchema.safeParse(goldenCase).success).toBe(true);
      expect(goldenCase.runs).toHaveLength(2);
      for (const run of goldenCase.runs) {
        expect(run.candidates).toHaveLength(3);
        expect(run.evaluations.map(({ finalRank }) => finalRank).sort()).toEqual([
          1, 2, 3,
        ]);
        expect(run.rewrites.length).toBeGreaterThan(0);
      }
    }
  });

  it("keeps drafts behind the human-review gate and exposes approvals", () => {
    const approvedIds = golden.GOLDEN_CASES.filter(
      ({ reviewStatus }) => reviewStatus === "approved",
    ).map(({ id }) => id);
    expect(golden.listGoldenCaseCatalog().map(({ id }) => id)).toEqual(
      approvedIds,
    );
    expect(golden.listGoldenCaseCatalog({ includeDraft: true })).toHaveLength(4);

    const draft = golden.GOLDEN_CASES.find(
      ({ reviewStatus }) => reviewStatus === "draft",
    );
    if (draft) {
      expect(() =>
        golden.resolveGoldenRun(draft.premise, draft.runs[0].audience),
      ).toThrow(/awaiting human review/i);
    }
  });

  it("can resolve exact drafts without an API key only for review tooling", () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const goldenCase = golden.GOLDEN_CASES[0];
    const resolved = golden.resolveGoldenRun(
      goldenCase.premise,
      goldenCase.runs[0].audience,
      { includeDraft: true },
    );
    expect(resolved.run.candidates).toEqual(goldenCase.runs[0].candidates);
    vi.unstubAllEnvs();
  });

  it("rejects unknown inputs and tampered candidate arrays", () => {
    const goldenCase = golden.GOLDEN_CASES[0];
    const run = goldenCase.runs[0];
    expect(() =>
      golden.resolveGoldenRun("Unknown premise", run.audience, {
        includeDraft: true,
      }),
    ).toThrow();
    expect(() =>
      golden.assertGoldenCandidates(run.candidates, run.candidates.slice(1)),
    ).toThrow(/exact candidates/i);
  });

  it("contains no obvious credential or private-contact fields", () => {
    const serialized = JSON.stringify(golden.GOLDEN_CASES);
    expect(serialized).not.toMatch(/GEMINI_API_KEY|AIza[0-9A-Za-z_-]{20,}/);
    expect(serialized).not.toMatch(/\bemail\b|@gmail\.com|participant name/i);
  });
});
