import { describe, expect, it } from "vitest";

import {
  EvaluateRequestSchema,
  GenerateRequestSchema,
  HumanFeedbackRecordSchema,
  RewriteRequestSchema,
  WriterOutputSchema,
} from "@/lib/schemas";
import { candidateFixture, writerOutputFixture } from "@/tests/fixtures";

describe("Day 1 schemas", () => {
  it("accepts exactly three distinct writer candidates", () => {
    expect(WriterOutputSchema.parse(writerOutputFixture).candidates).toHaveLength(3);
  });

  it("rejects duplicate mechanisms", () => {
    const duplicate = structuredClone(writerOutputFixture);
    duplicate.candidates[1].mechanism = duplicate.candidates[0].mechanism;
    expect(WriterOutputSchema.safeParse(duplicate).success).toBe(false);
  });

  it("rejects near-duplicate punchlines", () => {
    const duplicate = structuredClone(writerOutputFixture);
    duplicate.candidates[1].punchline = duplicate.candidates[0].punchline;
    duplicate.candidates[1].jokeText = duplicate.candidates[0].jokeText;
    expect(WriterOutputSchema.safeParse(duplicate).success).toBe(false);
  });

  it("validates empty and oversized requests", () => {
    expect(
      GenerateRequestSchema.safeParse({
        premise: " ",
        audienceProfileId: "nyc-tech-meetup",
      }).success,
    ).toBe(false);
    expect(
      GenerateRequestSchema.safeParse({
        premise: "x".repeat(801),
        audienceProfileId: "nyc-tech-meetup",
      }).success,
    ).toBe(false);
  });

  it("rejects tampered evaluator input with duplicate candidate identities", () => {
    const candidates = structuredClone(candidateFixture);
    candidates[1].id = candidates[0].id;
    expect(
      EvaluateRequestSchema.safeParse({
        premise: "AI confidence",
        audienceProfileId: "nyc-tech-meetup",
        candidates,
      }).success,
    ).toBe(false);
  });

  it("defines the later rewrite and human-feedback contracts", () => {
    expect(RewriteRequestSchema).toBeDefined();
    expect(HumanFeedbackRecordSchema).toBeDefined();
  });
});
