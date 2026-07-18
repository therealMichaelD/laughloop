import { AUDIENCE_PRESETS } from "@/lib/audience";
import { DEFAULT_MODEL_ID } from "@/lib/pipeline-config";
import { PROTOCOL_VERSION, STUDY_VERSION } from "@/lib/study/config";
import {
  StudyManifestSchema,
  type StudyManifest,
  type StudySourceCandidate,
} from "@/lib/study/schemas";

export const SYNTHETIC_PREVIEW_BLINDING_SECRET =
  "synthetic-preview-only-blinding-secret-not-for-production";

const premiseSeeds = [
  ["ai-confidence", "My AI assistant is extremely confident even when it is wrong."],
  ["video-silence", "Video meetings make every awkward silence feel scheduled."],
  ["self-checkout", "Grocery self-checkout turned customers into unpaid employees."],
  ["group-chat", "Group chats can discuss dinner for an hour without choosing a restaurant."],
  ["delivery-fees", "Delivery apps reveal the true price only after you are emotionally committed."],
  ["password-rules", "Password rules ask for a symbol, a number, and a small sacrifice."],
] as const;

const audienceIds = [
  "nyc-tech-meetup",
  "family-dinner",
  "college-open-mic",
  "corporate-all-hands",
] as const;

function candidate(input: {
  id: string;
  source: StudySourceCandidate["source"];
  jokeText: string;
  rank?: 1 | 2 | 3;
  score?: number;
}): StudySourceCandidate {
  return {
    candidateId: `study-source-${input.id}`,
    source: input.source,
    jokeText: input.jokeText,
    model: DEFAULT_MODEL_ID,
    promptVersion:
      input.source === "laughloop" ? "synthetic-preview-writer" : "synthetic-preview-baseline",
    mechanism: input.source === "laughloop" ? "misdirection" : undefined,
    predictedRank: input.rank,
    estimatedFit: input.score,
    disagreement: input.source === "laughloop" ? 0.67 : undefined,
    risk: input.source === "laughloop" ? "low" : undefined,
  };
}

export const SYNTHETIC_PREVIEW_MANIFEST: StudyManifest = StudyManifestSchema.parse({
  schemaVersion: 1,
  studyVersion: `${STUDY_VERSION}-synthetic-preview`,
  title: "SYNTHETIC PREVIEW — LaughLoop study interface",
  createdAt: "2026-07-16T22:00:00.000Z",
  model: DEFAULT_MODEL_ID,
  status: "approved",
  protocolVersion: PROTOCOL_VERSION,
  trials: [
    ...Array.from({ length: 12 }, (_, index) => {
      const [premiseId, premise] = premiseSeeds[index % premiseSeeds.length];
      const audienceId = audienceIds[index % audienceIds.length];
      const audience = AUDIENCE_PRESETS[audienceId];
      return {
        trialId: `trial-preview-primary-${String(index + 1).padStart(2, "0")}`,
        comparisonKind: "baseline" as const,
        premiseId: `premise-${premiseId}-${Math.floor(index / premiseSeeds.length) + 1}`,
        premise,
        audienceId,
        audienceSnapshot: audience,
        candidateA: candidate({
          id: `preview-primary-${index + 1}-a`,
          source: "laughloop",
          jokeText: `${premise.replace(/\.$/, "")} — for ${audience.name}, even the punchline checked the room first.`,
          rank: 1,
          score: 78 + (index % 9),
        }),
        candidateB: candidate({
          id: `preview-primary-${index + 1}-b`,
          source: "generic_baseline",
          jokeText: `${premise.replace(/\.$/, "")}. Apparently the setup also forgot the password.`,
        }),
        reviewStatus: "approved" as const,
        reviewNotes: "Synthetic interface fixture; never analyze as human evidence.",
      };
    }),
    ...Array.from({ length: 6 }, (_, index) => {
      const [premiseId, premise] = premiseSeeds[index];
      const audienceId = audienceIds[index % audienceIds.length];
      const audience = AUDIENCE_PRESETS[audienceId];
      return {
        trialId: `trial-preview-predictor-${String(index + 1).padStart(2, "0")}`,
        comparisonKind: "predictor_validation" as const,
        premiseId: `premise-${premiseId}-predictor`,
        premise,
        audienceId,
        audienceSnapshot: audience,
        candidateA: candidate({
          id: `preview-predictor-${index + 1}-a`,
          source: "laughloop",
          jokeText: `${premise.replace(/\.$/, "")}; the room voted before the Wi-Fi reconnected.`,
          rank: 1,
          score: 84,
        }),
        candidateB: candidate({
          id: `preview-predictor-${index + 1}-b`,
          source: "laughloop",
          jokeText: `${premise.replace(/\.$/, "")}; even the calendar declined the invitation.`,
          rank: 3,
          score: 61,
        }),
        reviewStatus: "approved" as const,
        reviewNotes: "Synthetic interface fixture; never analyze as human evidence.",
      };
    }),
  ],
});
