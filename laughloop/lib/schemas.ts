import { z } from "zod";

const conciseText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

export const MechanismSchema = z.enum([
  "misdirection",
  "rule_of_three",
  "analogy_or_exaggeration",
  "callback",
  "point_of_view_shift",
]);

export const AudienceProfileSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  venue: z.string().trim().min(1),
  relationship: z.enum([
    "strangers",
    "acquaintances",
    "coworkers",
    "friends",
    "family",
  ]),
  topicFamiliarity: z.enum(["low", "medium", "high"]),
  localeContext: z.string().trim().min(1).optional(),
  ageContext: z.string().trim().min(1).optional(),
  tonePreferences: z.array(z.string().trim().min(1)).min(1).max(6),
  energy: z.enum(["low", "medium", "high"]),
  edgeTolerance: z.enum(["clean", "light", "medium", "high"]),
  avoidTopics: z.array(z.string().trim().min(1)).max(12),
  notes: z.string().trim().min(1).max(500).optional(),
});

export const WriterCandidateSchema = z.object({
  mechanism: MechanismSchema,
  setup: conciseText("Setup", 320),
  punchline: conciseText("Punchline", 320),
  jokeText: conciseText("Joke text", 600),
  turn: conciseText("Comedic turn", 320),
  rationale: conciseText("Rationale", 320),
  estimatedSeconds: z.number().int().min(3).max(45),
});

function normalizedTokens(value: string) {
  return new Set(
    value
      .toLocaleLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((token) => token.length > 2),
  );
}

export function textSimilarity(left: string, right: string) {
  const leftTokens = normalizedTokens(left);
  const rightTokens = normalizedTokens(right);
  const union = new Set([...leftTokens, ...rightTokens]);

  if (union.size === 0) {
    return left.trim().toLocaleLowerCase() === right.trim().toLocaleLowerCase()
      ? 1
      : 0;
  }

  let intersection = 0;
  for (const token of leftTokens) {
    if (rightTokens.has(token)) intersection += 1;
  }

  return intersection / union.size;
}

export const WriterOutputSchema = z
  .object({
    candidates: z.array(WriterCandidateSchema).length(3),
  })
  .superRefine(({ candidates }, context) => {
    const mechanisms = new Set(candidates.map(({ mechanism }) => mechanism));
    if (mechanisms.size !== candidates.length) {
      context.addIssue({
        code: "custom",
        message: "All three candidates must use unique comedic mechanisms.",
        path: ["candidates"],
      });
    }

    for (let left = 0; left < candidates.length; left += 1) {
      for (let right = left + 1; right < candidates.length; right += 1) {
        const jokeSimilarity = textSimilarity(
          candidates[left].jokeText,
          candidates[right].jokeText,
        );
        const punchlineSimilarity = textSimilarity(
          candidates[left].punchline,
          candidates[right].punchline,
        );

        if (jokeSimilarity >= 0.72 || punchlineSimilarity >= 0.8) {
          context.addIssue({
            code: "custom",
            message:
              "Candidates must be genuinely different, not near-duplicate jokes.",
            path: ["candidates", right, "jokeText"],
          });
        }
      }
    }
  });

export const JokeCandidateSchema = WriterCandidateSchema.extend({
  id: z.string().regex(/^joke-[0-9a-f-]{36}$/i),
});

export const RiskSchema = z.enum(["low", "medium", "high"]);
const panelScore = z.number().int().min(1).max(5);

export const RawPanelVoteSchema = z.object({
  candidateId: z.string().trim().min(1),
  audienceFit: panelScore,
  surprise: panelScore,
  clarity: panelScore,
  originality: panelScore,
  voiceAlignment: panelScore,
  timing: panelScore,
  risk: RiskSchema,
  reasoning: conciseText("Vote reasoning", 420),
  improvement: conciseText("Vote improvement", 320),
});

export const RawPanelistSchema = z
  .object({
    panelistId: z.string().trim().min(1).max(80),
    perspective: conciseText("Panelist perspective", 240),
    votes: z.array(RawPanelVoteSchema).length(3),
  })
  .superRefine(({ votes }, context) => {
    const candidateIds = new Set(votes.map(({ candidateId }) => candidateId));
    if (candidateIds.size !== votes.length) {
      context.addIssue({
        code: "custom",
        message: "A panelist must vote exactly once for each candidate.",
        path: ["votes"],
      });
    }
  });

export const RawCandidateSummarySchema = z.object({
  candidateId: z.string().trim().min(1),
  whyItMayWork: conciseText("Why it may work", 420),
  whyItMayFail: conciseText("Why it may fail", 420),
  revisionAdvice: conciseText("Revision advice", 420),
});

export const RawEvaluatorOutputSchema = z
  .object({
    panelists: z.array(RawPanelistSchema).length(3),
    summaries: z.array(RawCandidateSummarySchema).length(3),
  })
  .superRefine(({ panelists, summaries }, context) => {
    const panelistIds = new Set(panelists.map(({ panelistId }) => panelistId));
    if (panelistIds.size !== panelists.length) {
      context.addIssue({
        code: "custom",
        message: "Panelist IDs must be unique.",
        path: ["panelists"],
      });
    }

    const summaryIds = new Set(summaries.map(({ candidateId }) => candidateId));
    if (summaryIds.size !== summaries.length) {
      context.addIssue({
        code: "custom",
        message: "Each candidate must have exactly one summary.",
        path: ["summaries"],
      });
    }
  });

export const PanelVoteSchema = RawPanelVoteSchema.extend({
  candidateId: JokeCandidateSchema.shape.id,
  panelistId: z.string().trim().min(1),
  panelistPerspective: conciseText("Panelist perspective", 240),
});

export const CandidateEvaluationSchema = z.object({
  candidateId: JokeCandidateSchema.shape.id,
  overallScore: z.number().int().min(0).max(100),
  finalRank: z.number().int().min(1).max(3),
  fitMedian: z.number().min(1).max(5),
  disagreement: z.number().min(0).max(4),
  disagreementLabel: z.enum(["low", "medium", "high"]),
  confidence: z.enum(["low", "medium", "high"]),
  aggregatedRisk: RiskSchema,
  whyItMayWork: conciseText("Why it may work", 420),
  whyItMayFail: conciseText("Why it may fail", 420),
  revisionAdvice: conciseText("Revision advice", 420),
  panelVotes: z.array(PanelVoteSchema).length(3),
});

export const GenerateRequestSchema = z.object({
  premise: z
    .string()
    .trim()
    .min(3, "Enter a premise with at least 3 characters.")
    .max(800, "Keep the premise to 800 characters or fewer."),
  audienceProfileId: z.literal("nyc-tech-meetup"),
});

export const GenerateResponseSchema = z.object({
  requestId: z.string().uuid(),
  model: z.string().trim().min(1),
  durationMs: z.number().int().nonnegative(),
  candidates: z.array(JokeCandidateSchema).length(3),
});

export const EvaluateRequestSchema = z
  .object({
    premise: GenerateRequestSchema.shape.premise,
    audienceProfileId: z.literal("nyc-tech-meetup"),
    candidates: z.array(JokeCandidateSchema).length(3),
  })
  .superRefine(({ candidates }, context) => {
    const ids = new Set(candidates.map(({ id }) => id));
    const mechanisms = new Set(candidates.map(({ mechanism }) => mechanism));
    if (ids.size !== candidates.length) {
      context.addIssue({
        code: "custom",
        message: "Candidate IDs must be unique.",
        path: ["candidates"],
      });
    }
    if (mechanisms.size !== candidates.length) {
      context.addIssue({
        code: "custom",
        message: "Candidate mechanisms must be unique.",
        path: ["candidates"],
      });
    }
  });

export const EvaluateResponseSchema = z
  .object({
    requestId: z.string().uuid(),
    model: z.string().trim().min(1),
    durationMs: z.number().int().nonnegative(),
    evaluations: z.array(CandidateEvaluationSchema).length(3),
  })
  .superRefine(({ evaluations }, context) => {
    const ranks = new Set(evaluations.map(({ finalRank }) => finalRank));
    const candidates = new Set(
      evaluations.map(({ candidateId }) => candidateId),
    );
    if (ranks.size !== 3 || ![1, 2, 3].every((rank) => ranks.has(rank))) {
      context.addIssue({
        code: "custom",
        message: "Evaluations must contain unique ranks 1, 2, and 3.",
        path: ["evaluations"],
      });
    }
    if (candidates.size !== 3) {
      context.addIssue({
        code: "custom",
        message: "Each candidate must have exactly one final evaluation.",
        path: ["evaluations"],
      });
    }
  });

export const RewriteRequestSchema = z.object({
  audience: AudienceProfileSchema,
  candidate: JokeCandidateSchema,
  operation: z.enum([
    "shorten_setup",
    "increase_surprise",
    "add_specificity",
    "add_tag",
    "make_safer",
    "make_bolder",
    "preserve_wording",
    "shift_point_of_view",
    "improve_spoken_rhythm",
  ]),
  evaluation: CandidateEvaluationSchema,
  preserveLines: z.array(z.string().trim().min(1)).max(8).default([]),
});

export const HumanFeedbackRecordSchema = z.object({
  id: z.string().uuid(),
  anonymousParticipantId: z.string().trim().min(1).max(100),
  createdAt: z.string().datetime(),
  audienceProfileId: z.string().trim().min(1),
  candidateId: JokeCandidateSchema.shape.id,
  reactionRating: z.number().int().min(1).max(5),
  wouldUse: z.boolean(),
  predictionComparison: z.enum(["weaker", "matched", "stronger"]),
  outcome: z.enum(["silence", "smile", "chuckle", "laugh", "strong_laugh"]),
  comment: z.string().trim().max(1000).optional(),
});

export type AudienceProfile = z.infer<typeof AudienceProfileSchema>;
export type Mechanism = z.infer<typeof MechanismSchema>;
export type WriterCandidate = z.infer<typeof WriterCandidateSchema>;
export type WriterOutput = z.infer<typeof WriterOutputSchema>;
export type JokeCandidate = z.infer<typeof JokeCandidateSchema>;
export type Risk = z.infer<typeof RiskSchema>;
export type RawPanelVote = z.infer<typeof RawPanelVoteSchema>;
export type RawEvaluatorOutput = z.infer<typeof RawEvaluatorOutputSchema>;
export type PanelVote = z.infer<typeof PanelVoteSchema>;
export type CandidateEvaluation = z.infer<typeof CandidateEvaluationSchema>;
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;
export type GenerateResponse = z.infer<typeof GenerateResponseSchema>;
export type EvaluateRequest = z.infer<typeof EvaluateRequestSchema>;
export type EvaluateResponse = z.infer<typeof EvaluateResponseSchema>;
export type RewriteRequest = z.infer<typeof RewriteRequestSchema>;
export type HumanFeedbackRecord = z.infer<typeof HumanFeedbackRecordSchema>;
