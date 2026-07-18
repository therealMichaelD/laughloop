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

  it("exposes only the four manually approved, complete scenarios", () => {
    const approvedIds = golden.GOLDEN_CASES.filter(
      ({ reviewStatus }) => reviewStatus === "approved",
    ).map(({ id }) => id);
    expect(approvedIds).toEqual([
      "ai-confidence-two-rooms",
      "video-meeting-two-rooms",
      "self-checkout-two-rooms",
      "group-chat-two-rooms",
    ]);
    expect(golden.listGoldenCaseCatalog().map(({ id }) => id)).toEqual(
      approvedIds,
    );
    expect(golden.listGoldenCaseCatalog({ includeDraft: true })).toHaveLength(4);
  });

  it("resolves every exact reviewed run without an API key", () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    for (const goldenCase of golden.GOLDEN_CASES) {
      for (const run of goldenCase.runs) {
        const resolved = golden.resolveGoldenRun(
          goldenCase.premise,
          run.audience,
        );
        expect(resolved.run.candidates).toEqual(run.candidates);
      }
    }
    vi.unstubAllEnvs();
  });

  it("allows only the exact cached rewrite paired with a reviewed run", () => {
    for (const goldenCase of golden.GOLDEN_CASES) {
      for (const run of goldenCase.runs) {
        const cached = run.rewrites[0];
        const candidate = run.candidates.find(
          ({ id }) => id === cached.candidateId,
        );
        if (!candidate) {
          throw new Error(`Missing cached candidate ${cached.candidateId}.`);
        }
        expect(
          golden.resolveGoldenRewrite({
            premise: goldenCase.premise,
            audience: run.audience,
            candidate,
            operation: cached.operation,
          }).rewrite,
        ).toEqual(cached);

        expect(() =>
          golden.resolveGoldenRewrite({
            premise: goldenCase.premise,
            audience: run.audience,
            candidate,
            operation:
              cached.operation === "add_tag" ? "make_safer" : "add_tag",
          }),
        ).toThrow(/not part of the reviewed demo case/i);
      }
    }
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
