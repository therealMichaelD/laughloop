import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const REQUIRED_VERCEL_EXCLUSIONS = [
  ".env.*",
  "data/study/.blinding-secret",
  "data/study/study-manifest.json",
  "data/study/study-key.json",
  "data/study/order-stability-plan.json",
  "data/study/order-stability-checkpoint.json",
  "data/study/raw/*",
  "docs/STUDY_STIMULUS_REVIEW.md",
];

describe("deployment archive boundary", () => {
  it("explicitly excludes every local secret and source-bearing study artifact", () => {
    const rules = new Set(
      readFileSync(path.join(process.cwd(), ".vercelignore"), "utf8")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("#")),
    );

    for (const requiredRule of REQUIRED_VERCEL_EXCLUSIONS) {
      expect(rules.has(requiredRule), requiredRule).toBe(true);
    }
  });
});
