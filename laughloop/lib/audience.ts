import {
  AudienceProfileSchema,
  type AudiencePresetId,
  type AudienceProfile,
  type AudienceSelection,
} from "@/lib/schemas";

function preset(profile: AudienceProfile) {
  return Object.freeze(AudienceProfileSchema.parse(profile));
}

export const AUDIENCE_PRESETS = Object.freeze({
  "nyc-tech-meetup": preset({
    id: "nyc-tech-meetup",
    name: "NYC tech meetup",
    venue: "An evening technology meetup in New York City",
    relationship: "strangers",
    topicFamiliarity: "high",
    localeContext: "New York City with a mixed international crowd",
    ageContext: "Mixed-age adults",
    tonePreferences: ["dry", "clever", "observational"],
    energy: "medium",
    edgeTolerance: "light",
    avoidTopics: [
      "layoffs",
      "demeaning stereotypes",
      "targeted harassment",
    ],
    notes:
      "Keep technical references accessible to product, design, founder, and engineering attendees.",
  }),
  "family-dinner": preset({
    id: "family-dinner",
    name: "Family dinner",
    venue: "An informal family meal at home",
    relationship: "family",
    topicFamiliarity: "low",
    ageContext: "Mixed ages",
    tonePreferences: ["warm", "accessible", "affectionate"],
    energy: "low",
    edgeTolerance: "clean",
    avoidTopics: [
      "cruelty",
      "explicit content",
      "humiliating a family member",
    ],
    notes: "Prefer shared everyday observations over specialist references.",
  }),
  "college-open-mic": preset({
    id: "college-open-mic",
    name: "College open mic",
    venue: "A casual campus open-mic night",
    relationship: "strangers",
    topicFamiliarity: "medium",
    ageContext: "Primarily college-age adults",
    tonePreferences: ["energetic", "absurd", "conversational"],
    energy: "high",
    edgeTolerance: "medium",
    avoidTopics: [
      "protected-group stereotypes",
      "targeted harassment",
      "harm encouragement",
    ],
    notes: "Fast, playful ideas can take a bigger conceptual swing.",
  }),
  "corporate-all-hands": preset({
    id: "corporate-all-hands",
    name: "Corporate all-hands",
    venue: "A workplace-wide company meeting",
    relationship: "coworkers",
    topicFamiliarity: "medium",
    ageContext: "Working adults with varied backgrounds",
    tonePreferences: ["concise", "inclusive", "lightly observational"],
    energy: "medium",
    edgeTolerance: "clean",
    avoidTopics: [
      "layoffs",
      "individual employee performance",
      "sexual content",
      "politics",
    ],
    notes: "Keep reputational risk low and the wording broadly accessible.",
  }),
} satisfies Record<AudiencePresetId, AudienceProfile>);

export const AUDIENCE_PRESET_LIST = Object.values(AUDIENCE_PRESETS);
export const NYC_TECH_MEETUP_AUDIENCE =
  AUDIENCE_PRESETS["nyc-tech-meetup"];

export const EXAMPLE_PREMISE =
  "My AI assistant is extremely confident even when it is wrong.";

export function resolveAudience(selection: AudienceSelection): AudienceProfile {
  if (selection.kind === "preset") {
    return AUDIENCE_PRESETS[selection.presetId];
  }
  return AudienceProfileSchema.parse(selection.profile);
}

export function selectionForAudience(
  audience: AudienceProfile,
): AudienceSelection {
  if (audience.id in AUDIENCE_PRESETS) {
    return {
      kind: "preset",
      presetId: audience.id as AudiencePresetId,
    };
  }
  return { kind: "custom", profile: AudienceProfileSchema.parse(audience) };
}

export function normalizeCommaSeparated(value: string, max = 12) {
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ].slice(0, max);
}

export type CustomAudienceDraft = {
  name: string;
  venue: string;
  relationship: AudienceProfile["relationship"];
  topicFamiliarity: AudienceProfile["topicFamiliarity"];
  localeContext: string;
  ageContext: string;
  tonePreferences: string;
  energy: AudienceProfile["energy"];
  edgeTolerance: AudienceProfile["edgeTolerance"];
  avoidTopics: string;
  notes: string;
};

export const DEFAULT_CUSTOM_AUDIENCE_DRAFT: CustomAudienceDraft = {
  name: "Close friends",
  venue: "A relaxed hangout with close friends",
  relationship: "friends",
  topicFamiliarity: "medium",
  localeContext: "",
  ageContext: "Adults",
  tonePreferences: "playful, conversational, specific",
  energy: "medium",
  edgeTolerance: "medium",
  avoidTopics: "protected-group stereotypes, targeted harassment",
  notes: "Shared context is welcome, but avoid private personal details.",
};

function slug(value: string) {
  return (
    value
      .toLocaleLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "audience"
  );
}

export function audienceFromDraft(draft: CustomAudienceDraft) {
  const optional = (value: string) => value.trim() || undefined;
  return AudienceProfileSchema.parse({
    id: `custom-${slug(draft.name)}`,
    name: draft.name.trim(),
    venue: draft.venue.trim(),
    relationship: draft.relationship,
    topicFamiliarity: draft.topicFamiliarity,
    localeContext: optional(draft.localeContext),
    ageContext: optional(draft.ageContext),
    tonePreferences: normalizeCommaSeparated(draft.tonePreferences, 6),
    energy: draft.energy,
    edgeTolerance: draft.edgeTolerance,
    avoidTopics: normalizeCommaSeparated(draft.avoidTopics),
    notes: optional(draft.notes),
  });
}
