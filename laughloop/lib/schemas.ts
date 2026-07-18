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
  id: conciseText("Audience ID", 80),
  name: conciseText("Audience name", 80),
  venue: conciseText("Venue", 160),
  relationship: z.enum([
    "strangers",
    "acquaintances",
    "coworkers",
    "friends",
    "family",
  ]),
  topicFamiliarity: z.enum(["low", "medium", "high"]),
  localeContext: conciseText("Locale context", 160).optional(),
  ageContext: conciseText("Age context", 120).optional(),
  tonePreferences: z
    .array(conciseText("Tone preference", 80))
    .min(1)
    .max(6),
  energy: z.enum(["low", "medium", "high"]),
  edgeTolerance: z.enum(["clean", "light", "medium", "high"]),
  avoidTopics: z.array(conciseText("Avoided topic", 80)).max(12),
  notes: conciseText("Audience notes", 500).optional(),
});

export const AudiencePresetIdSchema = z.enum([
  "nyc-tech-meetup",
  "family-dinner",
  "college-open-mic",
  "corporate-all-hands",
]);

export const AudienceSelectionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("preset"),
    presetId: AudiencePresetIdSchema,
  }),
  z.object({
    kind: z.literal("custom"),
    profile: AudienceProfileSchema,
  }),
]);

export const RequestModeSchema = z.enum(["live", "demo"]);
export const ResponseSourceSchema = z.enum(["live", "golden_demo"]);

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

const PremiseSchema = z
  .string()
  .trim()
  .min(3, "Enter a premise with at least 3 characters.")
  .max(800, "Keep the premise to 800 characters or fewer.");

const defaultAudienceSelection = {
  kind: "preset" as const,
  presetId: "nyc-tech-meetup" as const,
};

export const GenerateRequestSchema = z.object({
  premise: z
    .string()
    .pipe(PremiseSchema),
  audience: AudienceSelectionSchema.default(defaultAudienceSelection),
  mode: RequestModeSchema.default("live"),
});

export const GenerateResponseSchema = z.object({
  requestId: z.string().uuid(),
  model: z.string().trim().min(1),
  durationMs: z.number().int().nonnegative(),
  source: ResponseSourceSchema,
  candidates: z.array(JokeCandidateSchema).length(3),
});

export const EvaluateRequestSchema = z
  .object({
    premise: PremiseSchema,
    audience: AudienceSelectionSchema.default(defaultAudienceSelection),
    mode: RequestModeSchema.default("live"),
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
    source: ResponseSourceSchema,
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

export const RewriteOperationSchema = z.enum([
    "shorten_setup",
    "increase_surprise",
    "add_specificity",
    "add_tag",
    "make_safer",
    "make_bolder",
    "preserve_wording",
    "shift_point_of_view",
    "improve_spoken_rhythm",
]);

export const RewriteRequestSchema = z
  .object({
    premise: PremiseSchema,
    audience: AudienceSelectionSchema,
    mode: RequestModeSchema.default("live"),
    candidate: JokeCandidateSchema,
    operation: RewriteOperationSchema,
    evaluation: CandidateEvaluationSchema,
    preserveLines: z
      .array(conciseText("Line to preserve", 240))
      .max(8)
      .default([]),
    maxWords: z.number().int().min(8).max(120).default(60),
  })
  .superRefine(({ candidate, evaluation }, context) => {
    if (candidate.id !== evaluation.candidateId) {
      context.addIssue({
        code: "custom",
        message: "The evaluation must belong to the selected candidate.",
        path: ["evaluation", "candidateId"],
      });
    }
  });

export const RewriteResultSchema = z
  .object({
    rewrittenText: conciseText("Rewritten joke", 900),
    changeSummary: conciseText("Change summary", 420),
    preservedElements: z.array(conciseText("Preserved element", 240)).max(8),
    remainingRisk: RiskSchema,
  })
  .strict();

export const RewriteResponseSchema = z.object({
  requestId: z.string().uuid(),
  model: z.string().trim().min(1),
  durationMs: z.number().int().nonnegative(),
  source: ResponseSourceSchema,
  rewrite: RewriteResultSchema,
});

export const HumanFeedbackRecordSchema = z.object({
  id: z.string().uuid(),
  anonymousParticipantId: z.string().trim().min(1).max(100),
  createdAt: z.string().datetime(),
  audience: AudienceProfileSchema,
  premise: PremiseSchema,
  candidateId: JokeCandidateSchema.shape.id,
  jokeVariant: z.enum(["original", "rewritten"]),
  jokeText: conciseText("Tested joke", 900),
  predictedRank: z.number().int().min(1).max(3).optional(),
  estimatedFit: z.number().int().min(0).max(100).optional(),
  reactionRating: z.number().int().min(1).max(5),
  wouldUse: z.boolean(),
  predictionComparison: z.enum(["weaker", "matched", "stronger"]),
  outcome: z.enum(["silence", "smile", "chuckle", "laugh", "strong_laugh"]),
  comment: z.string().trim().max(1000).optional(),
});

export const FeedbackExportSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string().datetime(),
  records: z.array(HumanFeedbackRecordSchema),
});

export const GoldenRewriteSchema = z.object({
  candidateId: JokeCandidateSchema.shape.id,
  operation: RewriteOperationSchema,
  result: RewriteResultSchema,
});

export const GoldenRunSchema = z
  .object({
    audience: AudienceProfileSchema,
    candidates: z.array(JokeCandidateSchema).length(3),
    evaluations: z.array(CandidateEvaluationSchema).length(3),
    rewrites: z.array(GoldenRewriteSchema).min(1),
  })
  .superRefine(({ candidates, evaluations, rewrites }, context) => {
    const candidateIds = new Set(candidates.map(({ id }) => id));
    const mechanisms = new Set(candidates.map(({ mechanism }) => mechanism));
    const evaluationIds = new Set(
      evaluations.map(({ candidateId }) => candidateId),
    );
    const ranks = new Set(evaluations.map(({ finalRank }) => finalRank));

    if (mechanisms.size !== 3) {
      context.addIssue({
        code: "custom",
        message: "Golden runs require three unique mechanisms.",
        path: ["candidates"],
      });
    }
    if (
      evaluationIds.size !== 3 ||
      [...candidateIds].some((id) => !evaluationIds.has(id))
    ) {
      context.addIssue({
        code: "custom",
        message: "Golden evaluations must map to every candidate.",
        path: ["evaluations"],
      });
    }
    if (ranks.size !== 3 || ![1, 2, 3].every((rank) => ranks.has(rank))) {
      context.addIssue({
        code: "custom",
        message: "Golden evaluations require ranks 1, 2, and 3.",
        path: ["evaluations"],
      });
    }
    if (rewrites.some(({ candidateId }) => !candidateIds.has(candidateId))) {
      context.addIssue({
        code: "custom",
        message: "Golden rewrites must map to a candidate in the run.",
        path: ["rewrites"],
      });
    }
  });

export const GoldenCaseSchema = z.object({
  id: z.string().trim().min(1),
  premise: PremiseSchema,
  model: z.string().trim().min(1),
  promptVersions: z.object({
    writer: z.string().trim().min(1),
    evaluator: z.string().trim().min(1),
    rewriter: z.string().trim().min(1),
  }),
  reviewStatus: z.enum(["draft", "approved"]),
  runs: z.array(GoldenRunSchema).length(2),
});

export type AudienceProfile = z.infer<typeof AudienceProfileSchema>;
export type AudiencePresetId = z.infer<typeof AudiencePresetIdSchema>;
export type AudienceSelection = z.infer<typeof AudienceSelectionSchema>;
export type RequestMode = z.infer<typeof RequestModeSchema>;
export type ResponseSource = z.infer<typeof ResponseSourceSchema>;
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
export type RewriteOperation = z.infer<typeof RewriteOperationSchema>;
export type RewriteResult = z.infer<typeof RewriteResultSchema>;
export type RewriteResponse = z.infer<typeof RewriteResponseSchema>;
export type HumanFeedbackRecord = z.infer<typeof HumanFeedbackRecordSchema>;
export type FeedbackExport = z.infer<typeof FeedbackExportSchema>;
export type GoldenRun = z.infer<typeof GoldenRunSchema>;
export type GoldenCase = z.infer<typeof GoldenCaseSchema>;
