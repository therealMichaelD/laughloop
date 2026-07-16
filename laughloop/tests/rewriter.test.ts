import { describe, expect, it, vi } from "vitest";

import { NYC_TECH_MEETUP_AUDIENCE } from "@/lib/audience";
import {
  RewriteOperationSchema,
  RewriteRequestSchema,
  RewriteResultSchema,
} from "@/lib/schemas";
import { ModelOutputError } from "@/lib/server/errors";
import { buildRewriterPrompt } from "@/lib/server/prompts";
import { generateValidatedJson } from "@/lib/server/validated-generation";
import { validateRewriteEffect } from "@/lib/rewrite-validation";
import { candidateFixture } from "@/tests/fixtures";

const evaluation = {
  candidateId: candidateFixture[0].id,
  overallScore: 80,
  finalRank: 1,
  fitMedian: 4,
  disagreement: 0.5,
  disagreementLabel: "low" as const,
  confidence: "high" as const,
  aggregatedRisk: "low" as const,
  whyItMayWork: "The idea is clear.",
  whyItMayFail: "The final image is broad.",
  revisionAdvice: "Add one concrete detail.",
  panelVotes: ["enthusiast", "typical_attendee", "host"].map(
    (panelistId) => ({
      panelistId,
      panelistPerspective: `The ${panelistId} perspective.`,
      candidateId: candidateFixture[0].id,
      audienceFit: 4,
      surprise: 4,
      clarity: 4,
      originality: 4,
      voiceAlignment: 4,
      timing: 4,
      risk: "low" as const,
      reasoning: "Observable reasoning.",
      improvement: "Specific improvement.",
    }),
  ),
};

const validResult = {
  rewrittenText: "A single tighter rewritten joke.",
  changeSummary: "Shortened the setup.",
  preservedElements: ["central premise"],
  remainingRisk: "low" as const,
};

describe("targeted rewriter contracts", () => {
  it("accepts every supported operation and exactly one scalar operation", () => {
    for (const operation of RewriteOperationSchema.options) {
      expect(
        RewriteRequestSchema.safeParse({
          premise: "My AI is confidently wrong",
          audience: { kind: "preset", presetId: "nyc-tech-meetup" },
          candidate: candidateFixture[0],
          evaluation,
          operation,
        }).success,
      ).toBe(true);
    }
    expect(
      RewriteRequestSchema.safeParse({
        premise: "My AI is confidently wrong",
        audience: { kind: "preset", presetId: "nyc-tech-meetup" },
        candidate: candidateFixture[0],
        evaluation,
        operation: ["add_tag", "shorten_setup"],
      }).success,
    ).toBe(false);
  });

  it("requires one complete rewrite result, not a list or partial object", () => {
    expect(RewriteResultSchema.safeParse(validResult).success).toBe(true);
    expect(RewriteResultSchema.safeParse([validResult]).success).toBe(false);
    expect(
      RewriteResultSchema.safeParse({
        rewrittenText: "Partial",
        preservedElements: [],
      }).success,
    ).toBe(false);
  });

  it("places the selected operation and preserve list in the prompt", () => {
    const prompt = buildRewriterPrompt({
      premise: "My AI is confidently wrong",
      audience: NYC_TECH_MEETUP_AUDIENCE,
      candidate: candidateFixture[0],
      operation: "add_specificity",
      revisionAdvice: evaluation.revisionAdvice,
      whyItMayFail: evaluation.whyItMayFail,
      preserveLines: ["ten-step tutorial"],
      maxWords: 60,
    });
    expect(prompt).toContain("add_specificity");
    expect(prompt).toContain("ten-step tutorial");
  });

  it("rejects normalized no-op rewrites and ineffective structural operations", () => {
    expect(
      validateRewriteEffect({
        originalText: "Premium support.",
        operation: "add_specificity",
        result: { ...validResult, rewrittenText: "premium support" },
      }),
    ).toContain(
      "The rewrite must make a substantive change, not only capitalization, punctuation, or spacing.",
    );
    expect(
      validateRewriteEffect({
        originalText: "A setup with several words before the punchline.",
        operation: "shorten_setup",
        result: {
          ...validResult,
          rewrittenText: "A setup with several words before the same punchline.",
        },
      }).length,
    ).toBeGreaterThan(0);
    expect(
      validateRewriteEffect({
        originalText: "A complete original joke.",
        operation: "add_tag",
        result: { ...validResult, rewrittenText: "A complete rewrite." },
      }).length,
    ).toBeGreaterThan(0);
    expect(
      validateRewriteEffect({
        originalText: "机器人很自信。",
        operation: "add_specificity",
        result: { ...validResult, rewrittenText: "机器人在董事会上很自信。" },
      }),
    ).toEqual([]);
  });

  it("repairs malformed rewrite output once and then fails safely", async () => {
    const repaired = vi
      .fn<(prompt: string) => Promise<string>>()
      .mockResolvedValueOnce("not json")
      .mockResolvedValueOnce(JSON.stringify(validResult));
    await expect(
      generateValidatedJson({
        generate: repaired,
        prompt: "rewrite",
        schema: RewriteResultSchema,
      }),
    ).resolves.toEqual(validResult);
    expect(repaired).toHaveBeenCalledTimes(2);

    const broken = vi
      .fn<(prompt: string) => Promise<string>>()
      .mockResolvedValue("still bad");
    await expect(
      generateValidatedJson({
        generate: broken,
        prompt: "rewrite",
        schema: RewriteResultSchema,
      }),
    ).rejects.toBeInstanceOf(ModelOutputError);
    expect(broken).toHaveBeenCalledTimes(2);
  });
});
