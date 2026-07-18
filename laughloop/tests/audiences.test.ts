import { describe, expect, it } from "vitest";

import {
  AUDIENCE_PRESET_LIST,
  audienceFromDraft,
  DEFAULT_CUSTOM_AUDIENCE_DRAFT,
  normalizeCommaSeparated,
  resolveAudience,
} from "@/lib/audience";
import { AudienceProfileSchema } from "@/lib/schemas";

describe("audience presets and normalization", () => {
  it("validates four unique presets at module load", () => {
    expect(AUDIENCE_PRESET_LIST).toHaveLength(4);
    expect(new Set(AUDIENCE_PRESET_LIST.map(({ id }) => id)).size).toBe(4);
    for (const audience of AUDIENCE_PRESET_LIST) {
      expect(AudienceProfileSchema.safeParse(audience).success).toBe(true);
    }
  });

  it("resolves preset and custom selections through the same contract", () => {
    const preset = resolveAudience({
      kind: "preset",
      presetId: "family-dinner",
    });
    const custom = audienceFromDraft(DEFAULT_CUSTOM_AUDIENCE_DRAFT);
    expect(preset.name).toBe("Family dinner");
    expect(
      resolveAudience({ kind: "custom", profile: custom }),
    ).toEqual(custom);
  });

  it("trims and deduplicates comma-separated fields", () => {
    expect(normalizeCommaSeparated(" dry, clever, dry, , warm ")).toEqual([
      "dry",
      "clever",
      "warm",
    ]);
  });

  it("rejects incomplete custom audiences", () => {
    expect(() =>
      audienceFromDraft({
        ...DEFAULT_CUSTOM_AUDIENCE_DRAFT,
        tonePreferences: "",
      }),
    ).toThrow();
  });

  it("rejects oversized custom-audience fields at the shared server boundary", () => {
    const audience = audienceFromDraft(DEFAULT_CUSTOM_AUDIENCE_DRAFT);

    expect(
      AudienceProfileSchema.safeParse({
        ...audience,
        venue: "x".repeat(161),
      }).success,
    ).toBe(false);
    expect(
      AudienceProfileSchema.safeParse({
        ...audience,
        tonePreferences: ["x".repeat(81)],
      }).success,
    ).toBe(false);
    expect(
      AudienceProfileSchema.safeParse({
        ...audience,
        avoidTopics: ["x".repeat(81)],
      }).success,
    ).toBe(false);
  });
});
