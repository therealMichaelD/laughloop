import { describe, expect, it } from "vitest";

import { analyzeStudyResponses, importStudyResponses } from "@/lib/study/analysis";
import { buildPublicStudyArtifacts } from "@/lib/study/public-packet";
import {
  SYNTHETIC_PREVIEW_BLINDING_SECRET,
  SYNTHETIC_PREVIEW_MANIFEST,
} from "@/lib/study/preview-fixture";
import type { OrderStability, StudyResponseExport } from "@/lib/study/schemas";

const artifacts = buildPublicStudyArtifacts(
  SYNTHETIC_PREVIEW_MANIFEST,
  SYNTHETIC_PREVIEW_BLINDING_SECRET,
);
const firstPrimary = artifacts.studyKey.trials.find(
  ({ comparisonKind }) => comparisonKind === "baseline",
)!;
const firstPredictor = artifacts.studyKey.trials.find(
  ({ comparisonKind }) => comparisonKind === "predictor_validation",
)!;

const orderStability: OrderStability = {
  schemaVersion: 1,
  studyVersion: SYNTHETIC_PREVIEW_MANIFEST.studyVersion,
  generatedAt: "2026-07-16T00:00:00.000Z",
  status: "not_run",
  plannedSets: 6,
  completedSets: 0,
  evaluatedSets: 0,
  topChoiceMatches: 0,
  topChoiceAgreementRate: null,
  pairwiseOrderAgreementRate: null,
  unstableTopChoices: 0,
  sets: [],
  notes: ["Pending"],
};

function responseExport(input: {
  participant: number;
  trial: typeof firstPrimary;
  preference: "left" | "right" | "tie";
  originality?: "left" | "right" | "tie";
  provenance?: "human" | "synthetic_preview";
  swap?: boolean;
}): StudyResponseExport {
  const candidates = input.swap
    ? [...input.trial.candidates].reverse()
    : input.trial.candidates;
  return {
    schemaVersion: 1,
    studyVersion: SYNTHETIC_PREVIEW_MANIFEST.studyVersion,
    anonymousParticipantId: `participant-${input.participant.toString(16).padStart(12, "0")}`,
    startedAt: "2026-07-16T00:00:00.000Z",
    completedAt: "2026-07-16T00:05:00.000Z",
    assignmentVersion: "balanced-v1",
    dataProvenance: input.provenance ?? "human",
    responses: [
      {
        responseId: `00000000-0000-4000-8000-${input.participant.toString().padStart(12, "0")}`,
        trialId: input.trial.trialId,
        shownLeftCandidateId: candidates[0].publicCandidateId,
        shownRightCandidateId: candidates[1].publicCandidateId,
        preference: input.preference,
        leftFitRating: 5,
        rightFitRating: 2,
        originalityChoice: input.originality ?? "left",
        answeredAt: "2026-07-16T00:04:00.000Z",
      },
    ],
  };
}

describe("study import, deduplication, and source-aware metrics", () => {
  it("maps left/right choices back to source regardless of orientation", () => {
    const laughLoopFirst = firstPrimary.candidates[0].source === "laughloop";
    const exported = [
      responseExport({
        participant: 1,
        trial: firstPrimary,
        preference: laughLoopFirst ? "left" : "right",
      }),
      responseExport({
        participant: 2,
        trial: firstPrimary,
        preference: laughLoopFirst ? "right" : "left",
        swap: true,
      }),
      responseExport({ participant: 3, trial: firstPrimary, preference: "tie" }),
    ];
    const imported = importStudyResponses({
      files: exported.map((data, index) => ({ filename: `${index}.json`, data })),
      studyVersion: SYNTHETIC_PREVIEW_MANIFEST.studyVersion,
      studyKey: artifacts.studyKey,
    });
    const results = analyzeStudyResponses({
      manifest: SYNTHETIC_PREVIEW_MANIFEST,
      studyKey: artifacts.studyKey,
      imported,
      orderStability,
      generatedAt: "2026-07-16T00:10:00.000Z",
    });
    expect(results.laughLoopWins).toBe(2);
    expect(results.baselineWins).toBe(0);
    expect(results.ties).toBe(1);
    expect(results.laughLoopWinRateExcludingTies).toBe(1);
    expect(results.participantCount).toBe(3);
  });

  it("excludes synthetic previews, duplicate exports, and candidates from another trial", () => {
    const valid = responseExport({ participant: 4, trial: firstPrimary, preference: "left" });
    const synthetic = responseExport({
      participant: 5,
      trial: firstPrimary,
      preference: "left",
      provenance: "synthetic_preview",
    });
    const wrongCandidate = structuredClone(
      responseExport({ participant: 6, trial: firstPrimary, preference: "left" }),
    );
    wrongCandidate.responses[0].shownRightCandidateId =
      firstPredictor.candidates[0].publicCandidateId;
    const imported = importStudyResponses({
      files: [
        { filename: "a.json", data: valid },
        { filename: "a-copy.json", data: valid },
        { filename: "preview.json", data: synthetic },
        { filename: "wrong.json", data: wrongCandidate },
        { filename: "malformed.json", data: { nope: true } },
      ],
      studyVersion: SYNTHETIC_PREVIEW_MANIFEST.studyVersion,
      studyKey: artifacts.studyKey,
    });
    expect(imported.responses).toHaveLength(1);
    expect(imported.exclusions).toEqual(
      expect.arrayContaining([
        { reason: "duplicate_response_id", count: 1 },
        { reason: "synthetic_preview", count: 1 },
        { reason: "candidate_not_in_trial", count: 1 },
        { reason: "invalid_export", count: 1 },
      ]),
    );
  });

  it("reports predictor agreement without calling it objective accuracy", () => {
    const higher = [...firstPredictor.candidates].sort(
      (left, right) => (left.predictedRank ?? 4) - (right.predictedRank ?? 4),
    )[0];
    const higherIsLeft = higher.publicCandidateId === firstPredictor.candidates[0].publicCandidateId;
    const imported = importStudyResponses({
      files: [
        {
          filename: "predictor.json",
          data: responseExport({
            participant: 7,
            trial: firstPredictor,
            preference: higherIsLeft ? "left" : "right",
          }),
        },
      ],
      studyVersion: SYNTHETIC_PREVIEW_MANIFEST.studyVersion,
      studyKey: artifacts.studyKey,
    });
    const results = analyzeStudyResponses({
      manifest: SYNTHETIC_PREVIEW_MANIFEST,
      studyKey: artifacts.studyKey,
      imported,
      orderStability,
    });
    expect(results.predictorAgreement).toMatchObject({
      comparisons: 1,
      agreements: 1,
      agreementRate: 1,
    });
    expect(results.calibrationDecision.status).toBe("insufficient_data");
  });
});
