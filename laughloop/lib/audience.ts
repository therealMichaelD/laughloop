import type { AudienceProfile } from "@/lib/schemas";

export const NYC_TECH_MEETUP_AUDIENCE = {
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
  avoidTopics: ["layoffs", "demeaning stereotypes", "targeted harassment"],
  notes:
    "Keep technical references accessible to product, design, founder, and engineering attendees.",
} satisfies AudienceProfile;

export const EXAMPLE_PREMISE =
  "My AI assistant is extremely confident even when it is wrong.";
