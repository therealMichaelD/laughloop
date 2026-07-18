import { z } from "zod";

import {
  AudienceProfileSchema,
  CandidateEvaluationSchema,
  JokeCandidateSchema,
  MechanismSchema,
  RiskSchema,
} from "@/lib/schemas";

const isoTimestamp = z.string().datetime();
const shortText = (max: number) => z.string().trim().min(1).max(max);
const studyVersion = z.string().trim().min(1).max(80);
const trialId = z.string().regex(/^trial-[a-z0-9][a-z0-9-]{1,79}$/);
const canonicalCandidateId = z
  .string()
  .regex(/^study-source-[a-z0-9][a-z0-9-]{2,79}$/);

export const OPAQUE_STUDY_CANDIDATE_ID = /^cand-[0-9a-f]{16}$/;
export const PARTICIPANT_ID = /^participant-[0-9a-f]{12}$/;

export const ComparisonKindSchema = z.enum([
  "baseline",
  "predictor_validation",
]);

export const StudySourceSchema = z.enum([
  "laughloop",
  "generic_baseline",
]);

export const StudySourceCandidateSchema = z
  .object({
    candidateId: canonicalCandidateId,
    source: StudySourceSchema,
    jokeText: shortText(900),
    model: shortText(120),
    promptVersion: shortText(120),
    mechanism: MechanismSchema.optional(),
    predictedRank: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    estimatedFit: z.number().int().min(0).max(100).optional(),
    disagreement: z.number().min(0).max(4).optional(),
    risk: RiskSchema.optional(),
  })
  .strict();

export const StudyManifestTrialSchema = z
  .object({
    trialId,
    comparisonKind: ComparisonKindSchema,
    premiseId: z.string().regex(/^premise-[a-z0-9][a-z0-9-]{2,79}$/),
    premise: shortText(800),
    audienceId: shortText(100),
    audienceSnapshot: AudienceProfileSchema,
    candidateA: StudySourceCandidateSchema,
    candidateB: StudySourceCandidateSchema,
    reviewStatus: z.enum(["draft", "approved"]),
    reviewNotes: z.string().trim().max(1000).optional(),
  })
  .strict()
  .superRefine((trial, context) => {
    if (trial.audienceId !== trial.audienceSnapshot.id) {
      context.addIssue({
        code: "custom",
        path: ["audienceId"],
        message: "Audience ID must match the frozen audience snapshot.",
      });
    }
    if (trial.candidateA.candidateId === trial.candidateB.candidateId) {
      context.addIssue({
        code: "custom",
        path: ["candidateB", "candidateId"],
        message: "A study pair requires two distinct candidates.",
      });
    }

    const sources = [trial.candidateA.source, trial.candidateB.source];
    if (
      trial.comparisonKind === "baseline" &&
      !(sources.includes("laughloop") && sources.includes("generic_baseline"))
    ) {
      context.addIssue({
        code: "custom",
        path: ["comparisonKind"],
        message: "Baseline trials require one LaughLoop and one generic candidate.",
      });
    }
    if (
      trial.comparisonKind === "predictor_validation" &&
      sources.some((source) => source !== "laughloop")
    ) {
      context.addIssue({
        code: "custom",
        path: ["comparisonKind"],
        message: "Predictor-validation trials require two LaughLoop candidates.",
      });
    }
  });

export const StudyManifestSchema = z
  .object({
    schemaVersion: z.literal(1),
    studyVersion,
    title: shortText(160),
    createdAt: isoTimestamp,
    model: shortText(120),
    status: z.enum(["draft", "approved", "retired"]),
    protocolVersion: shortText(40),
    trials: z.array(StudyManifestTrialSchema),
  })
  .strict()
  .superRefine(({ trials }, context) => {
    const ids = new Set<string>();
    for (const [index, trial] of trials.entries()) {
      if (ids.has(trial.trialId)) {
        context.addIssue({
          code: "custom",
          path: ["trials", index, "trialId"],
          message: "Trial IDs must be unique.",
        });
      }
      ids.add(trial.trialId);
    }
  });

export const PublicStudyAudienceSchema = z
  .object({
    id: shortText(100),
    name: shortText(120),
    venue: shortText(240),
    relationship: shortText(80),
    topicFamiliarity: shortText(40),
    tonePreferences: z.array(shortText(80)).min(1).max(6),
    edgeTolerance: shortText(40),
  })
  .strict();

export const PublicStudyCandidateSchema = z
  .object({
    candidateId: z.string().regex(OPAQUE_STUDY_CANDIDATE_ID),
    jokeText: shortText(900),
  })
  .strict();

export const PublicStudyTrialSchema = z
  .object({
    trialId,
    premise: shortText(800),
    audience: PublicStudyAudienceSchema,
    candidates: z.tuple([
      PublicStudyCandidateSchema,
      PublicStudyCandidateSchema,
    ]),
  })
  .strict()
  .superRefine(({ candidates }, context) => {
    if (candidates[0].candidateId === candidates[1].candidateId) {
      context.addIssue({
        code: "custom",
        path: ["candidates", 1, "candidateId"],
        message: "Public trials require two distinct opaque candidate IDs.",
      });
    }
  });

export const PublicStudyPacketSchema = z
  .object({
    schemaVersion: z.literal(1),
    studyVersion,
    title: shortText(160),
    trials: z.array(PublicStudyTrialSchema),
  })
  .strict()
  .superRefine(({ trials }, context) => {
    const ids = new Set<string>();
    for (const [index, trial] of trials.entries()) {
      if (ids.has(trial.trialId)) {
        context.addIssue({
          code: "custom",
          path: ["trials", index, "trialId"],
          message: "Public trial IDs must be unique.",
        });
      }
      ids.add(trial.trialId);
    }
  });

export const StudyKeyCandidateSchema = z
  .object({
    publicCandidateId: z.string().regex(OPAQUE_STUDY_CANDIDATE_ID),
    canonicalCandidateId,
    source: StudySourceSchema,
    predictedRank: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    estimatedFit: z.number().int().min(0).max(100).optional(),
  })
  .strict();

export const StudyKeySchema = z
  .object({
    schemaVersion: z.literal(1),
    studyVersion,
    trials: z.array(
      z
        .object({
          trialId,
          comparisonKind: ComparisonKindSchema,
          audienceId: shortText(100),
          candidates: z.tuple([
            StudyKeyCandidateSchema,
            StudyKeyCandidateSchema,
          ]),
        })
        .strict(),
    ),
  })
  .strict();

export const AssignmentRequestSchema = z
  .object({
    anonymousParticipantId: z.string().regex(PARTICIPANT_ID),
    studyVersion,
    preview: z.boolean().default(false),
  })
  .strict();

export const StudyAssignmentSchema = z
  .object({
    schemaVersion: z.literal(1),
    studyVersion,
    assignmentVersion: shortText(80),
    anonymousParticipantId: z.string().regex(PARTICIPANT_ID),
    isSyntheticPreview: z.boolean(),
    trials: z.array(PublicStudyTrialSchema).min(1),
  })
  .strict()
  .superRefine(({ trials }, context) => {
    if (new Set(trials.map(({ trialId: id }) => id)).size !== trials.length) {
      context.addIssue({
        code: "custom",
        path: ["trials"],
        message: "An assignment cannot contain duplicate trials.",
      });
    }
  });

const rating = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);

export const PairwiseResponseSchema = z
  .object({
    responseId: z.string().uuid(),
    trialId,
    shownLeftCandidateId: z.string().regex(OPAQUE_STUDY_CANDIDATE_ID),
    shownRightCandidateId: z.string().regex(OPAQUE_STUDY_CANDIDATE_ID),
    preference: z.enum(["left", "right", "tie"]),
    leftFitRating: rating,
    rightFitRating: rating,
    originalityChoice: z.enum(["left", "right", "tie"]),
    optionalComment: z.string().trim().max(1000).optional(),
    answeredAt: isoTimestamp,
  })
  .strict()
  .superRefine((response, context) => {
    if (response.shownLeftCandidateId === response.shownRightCandidateId) {
      context.addIssue({
        code: "custom",
        path: ["shownRightCandidateId"],
        message: "Left and right candidate IDs must differ.",
      });
    }
  });

export const StudyTrialDraftSchema = z
  .object({
    preference: z.enum(["left", "right", "tie"]).optional(),
    leftFitRating: rating.optional(),
    rightFitRating: rating.optional(),
    originalityChoice: z.enum(["left", "right", "tie"]).optional(),
    optionalComment: z.string().max(1000).default(""),
  })
  .strict();

export const StudySessionSchema = z
  .object({
    schemaVersion: z.literal(1),
    studyVersion,
    assignmentVersion: shortText(80),
    anonymousParticipantId: z.string().regex(PARTICIPANT_ID),
    isSyntheticPreview: z.boolean(),
    startedAt: isoTimestamp,
    assignment: StudyAssignmentSchema,
    drafts: z.record(z.string(), StudyTrialDraftSchema).default({}),
    responses: z.array(PairwiseResponseSchema),
  })
  .strict()
  .superRefine((session, context) => {
    if (session.assignment.studyVersion !== session.studyVersion) {
      context.addIssue({
        code: "custom",
        path: ["assignment", "studyVersion"],
        message: "Assignment and session study versions must match.",
      });
    }
    if (session.assignment.assignmentVersion !== session.assignmentVersion) {
      context.addIssue({
        code: "custom",
        path: ["assignment", "assignmentVersion"],
        message: "Assignment and session algorithm versions must match.",
      });
    }
    if (
      session.assignment.anonymousParticipantId !==
      session.anonymousParticipantId
    ) {
      context.addIssue({
        code: "custom",
        path: ["assignment", "anonymousParticipantId"],
        message: "Assignment and session participant IDs must match.",
      });
    }
  });

export const StudyResponseExportSchema = z
  .object({
    schemaVersion: z.literal(1),
    studyVersion,
    anonymousParticipantId: z.string().regex(PARTICIPANT_ID),
    startedAt: isoTimestamp,
    completedAt: isoTimestamp,
    assignmentVersion: shortText(80),
    dataProvenance: z.enum(["human", "synthetic_preview"]),
    responses: z.array(PairwiseResponseSchema).min(1),
  })
  .strict();

export const CalibrationDecisionSchema = z
  .object({
    status: z.enum([
      "not_attempted",
      "insufficient_data",
      "rejected",
      "accepted",
    ]),
    reason: shortText(600),
    heldOutMetric: shortText(120).optional(),
    baselineValue: z.number().optional(),
    candidateValue: z.number().optional(),
  })
  .strict();

export const OrderStabilitySchema = z
  .object({
    schemaVersion: z.literal(1),
    studyVersion,
    generatedAt: isoTimestamp,
    status: z.enum(["not_run", "partial", "complete"]),
    plannedSets: z.number().int().nonnegative(),
    completedSets: z.number().int().nonnegative(),
    evaluatedSets: z.number().int().nonnegative(),
    topChoiceMatches: z.number().int().nonnegative(),
    topChoiceAgreementRate: z.number().min(0).max(1).nullable(),
    pairwiseOrderAgreementRate: z.number().min(0).max(1).nullable(),
    unstableTopChoices: z.number().int().nonnegative(),
    sets: z.array(
      z.object({
        setId: shortText(100),
        topChoiceMatch: z.boolean(),
        pairwiseAgreements: z.number().int().min(0).max(3),
        pairwiseComparisons: z.literal(3),
        maximumScoreMovement: z.number().nonnegative(),
        confidenceLabelChanges: z.number().int().nonnegative(),
      }),
    ),
    notes: z.array(shortText(500)),
  })
  .strict();

export const OrderStabilityPlanSchema = z
  .object({
    schemaVersion: z.literal(1),
    studyVersion,
    plannedAt: isoTimestamp,
    model: shortText(120),
    promptVersion: shortText(120),
    sets: z.array(
      z.object({
        setId: z.string().regex(/^stability-[a-z0-9-]+$/),
        premise: shortText(800),
        audience: AudienceProfileSchema,
        candidates: z.tuple([
          JokeCandidateSchema,
          JokeCandidateSchema,
          JokeCandidateSchema,
        ]),
        permutations: z.tuple([
          z.tuple([z.number().int().min(0).max(2), z.number().int().min(0).max(2), z.number().int().min(0).max(2)]),
          z.tuple([z.number().int().min(0).max(2), z.number().int().min(0).max(2), z.number().int().min(0).max(2)]),
        ]),
      }),
    ).max(6),
  })
  .strict()
  .superRefine(({ sets }, context) => {
    if (sets.length > 0 && sets.length < 4) {
      context.addIssue({
        code: "custom",
        path: ["sets"],
        message: "A frozen stability plan requires at least four candidate sets.",
      });
    }
    for (const [setIndex, set] of sets.entries()) {
      for (const [permutationIndex, permutation] of set.permutations.entries()) {
        if (new Set(permutation).size !== 3) {
          context.addIssue({
            code: "custom",
            path: ["sets", setIndex, "permutations", permutationIndex],
            message: "Every stability permutation must contain indices 0, 1, and 2 once.",
          });
        }
      }
    }
  });

export const OrderStabilityCheckpointSchema = z
  .object({
    schemaVersion: z.literal(1),
    studyVersion,
    runs: z.array(
      z.object({
        setId: z.string().regex(/^stability-[a-z0-9-]+$/),
        first: z.array(CandidateEvaluationSchema).length(3).optional(),
        second: z.array(CandidateEvaluationSchema).length(3).optional(),
      }),
    ),
  })
  .strict();

export const AggregateStudyResultsSchema = z
  .object({
    schemaVersion: z.literal(1),
    studyVersion,
    generatedAt: isoTimestamp,
    collectionStatus: z.enum(["not_started", "in_progress", "threshold_met"]),
    participantCount: z.number().int().nonnegative(),
    validResponseCount: z.number().int().nonnegative(),
    primaryBaselineComparisonCount: z.number().int().nonnegative(),
    predictorValidationCount: z.number().int().nonnegative(),
    laughLoopWins: z.number().int().nonnegative(),
    baselineWins: z.number().int().nonnegative(),
    ties: z.number().int().nonnegative(),
    laughLoopWinRateExcludingTies: z.number().min(0).max(1).nullable(),
    meanAudienceFitDifference: z.number().nullable(),
    medianAudienceFitDifference: z.number().nullable(),
    fitDifferenceCounts: z.object({
      positive: z.number().int().nonnegative(),
      zero: z.number().int().nonnegative(),
      negative: z.number().int().nonnegative(),
    }),
    originality: z.object({
      laughLoopWins: z.number().int().nonnegative(),
      baselineWins: z.number().int().nonnegative(),
      ties: z.number().int().nonnegative(),
    }),
    predictorAgreement: z.object({
      comparisons: z.number().int().nonnegative(),
      agreements: z.number().int().nonnegative(),
      disagreements: z.number().int().nonnegative(),
      ties: z.number().int().nonnegative(),
      agreementRate: z.number().min(0).max(1).nullable(),
    }),
    orderStability: OrderStabilitySchema.pick({
      evaluatedSets: true,
      topChoiceMatches: true,
      topChoiceAgreementRate: true,
      pairwiseOrderAgreementRate: true,
    }),
    calibrationDecision: CalibrationDecisionSchema,
    byAudience: z.array(
      z.object({
        audienceId: shortText(100),
        comparisons: z.number().int().nonnegative(),
        laughLoopWins: z.number().int().nonnegative(),
        baselineWins: z.number().int().nonnegative(),
        ties: z.number().int().nonnegative(),
      }),
    ),
    participantSensitivity: z.array(
      z.object({
        comparisons: z.number().int().nonnegative(),
        laughLoopWinShareExcludingTies: z.number().min(0).max(1).nullable(),
      }),
    ),
    exclusions: z.array(
      z.object({ reason: shortText(160), count: z.number().int().nonnegative() }),
    ),
  })
  .strict();

export type ComparisonKind = z.infer<typeof ComparisonKindSchema>;
export type StudySource = z.infer<typeof StudySourceSchema>;
export type StudySourceCandidate = z.infer<typeof StudySourceCandidateSchema>;
export type StudyManifestTrial = z.infer<typeof StudyManifestTrialSchema>;
export type StudyManifest = z.infer<typeof StudyManifestSchema>;
export type PublicStudyTrial = z.infer<typeof PublicStudyTrialSchema>;
export type PublicStudyPacket = z.infer<typeof PublicStudyPacketSchema>;
export type StudyKey = z.infer<typeof StudyKeySchema>;
export type StudyAssignment = z.infer<typeof StudyAssignmentSchema>;
export type PairwiseResponse = z.infer<typeof PairwiseResponseSchema>;
export type StudyTrialDraft = z.infer<typeof StudyTrialDraftSchema>;
export type StudySession = z.infer<typeof StudySessionSchema>;
export type StudyResponseExport = z.infer<typeof StudyResponseExportSchema>;
export type AggregateStudyResults = z.infer<typeof AggregateStudyResultsSchema>;
export type OrderStability = z.infer<typeof OrderStabilitySchema>;
export type OrderStabilityPlan = z.infer<typeof OrderStabilityPlanSchema>;
export type OrderStabilityCheckpoint = z.infer<
  typeof OrderStabilityCheckpointSchema
>;
