import { describe, expect, it, vi } from "vitest";

import { buildPublicStudyArtifacts, publicPacketContainsSourceLabels } from "@/lib/study/public-packet";
import {
  SYNTHETIC_PREVIEW_BLINDING_SECRET,
  SYNTHETIC_PREVIEW_MANIFEST,
} from "@/lib/study/preview-fixture";
import { buildStimulusReviewDocument } from "@/lib/study/review-document";
import {
  OPAQUE_STUDY_CANDIDATE_ID,
  PublicStudyPacketSchema,
  StudyManifestSchema,
  StudyResponseExportSchema,
} from "@/lib/study/schemas";

vi.mock("server-only", () => ({}));

describe("Day 3 study schemas and blinding", () => {
  it("validates the complete synthetic manifest and source-free public projection", () => {
    expect(StudyManifestSchema.safeParse(SYNTHETIC_PREVIEW_MANIFEST).success).toBe(true);
    const { publicPacket } = buildPublicStudyArtifacts(
      SYNTHETIC_PREVIEW_MANIFEST,
      SYNTHETIC_PREVIEW_BLINDING_SECRET,
    );
    expect(PublicStudyPacketSchema.safeParse(publicPacket).success).toBe(true);
    expect(publicPacket.trials).toHaveLength(18);
    expect(publicPacketContainsSourceLabels(publicPacket)).toBe(false);
    expect(JSON.stringify(publicPacket.trials)).not.toMatch(
      /generic_baseline|comparisonKind|predictedRank|estimatedFit|mechanism/i,
    );
    for (const trial of publicPacket.trials) {
      for (const candidate of trial.candidates) {
        expect(candidate.candidateId).toMatch(OPAQUE_STUDY_CANDIDATE_ID);
      }
    }
  });

  it("keeps every trial out of the packet while the manifest is still draft", () => {
    const manifest = StudyManifestSchema.parse({
      ...SYNTHETIC_PREVIEW_MANIFEST,
      status: "draft",
    });
    expect(
      buildPublicStudyArtifacts(
        manifest,
        SYNTHETIC_PREVIEW_BLINDING_SECRET,
      ).publicPacket.trials,
    ).toEqual([]);
  });

  it("requires a private secret and changes the public projection when it changes", () => {
    expect(() =>
      buildPublicStudyArtifacts(SYNTHETIC_PREVIEW_MANIFEST, "too-short"),
    ).toThrow(/at least 32 characters/i);

    const first = buildPublicStudyArtifacts(
      SYNTHETIC_PREVIEW_MANIFEST,
      "test-only-blinding-secret-number-one",
    );
    const second = buildPublicStudyArtifacts(
      SYNTHETIC_PREVIEW_MANIFEST,
      "test-only-blinding-secret-number-two",
    );
    expect(
      first.publicPacket.trials[0].candidates.map(({ candidateId }) => candidateId),
    ).not.toEqual(
      second.publicPacket.trials[0].candidates.map(({ candidateId }) => candidateId),
    );
  });

  it("renders the review document as frozen only after every approval gate passes", () => {
    expect(buildStimulusReviewDocument(SYNTHETIC_PREVIEW_MANIFEST)).toContain(
      "APPROVED — FROZEN FOR PARTICIPANT TESTING",
    );

    const draft = StudyManifestSchema.parse({
      ...SYNTHETIC_PREVIEW_MANIFEST,
      status: "draft",
    });
    expect(buildStimulusReviewDocument(draft)).toContain(
      "HUMAN APPROVAL REQUIRED UNTIL EVERY TRIAL IS REVIEWED",
    );
  });

  it("rejects source-bearing opaque IDs and invalid response ratings", () => {
    const invalid = {
      schemaVersion: 1,
      studyVersion: "laughloop-day3-v1",
      anonymousParticipantId: "participant-000000000001",
      startedAt: "2026-07-16T00:00:00.000Z",
      completedAt: "2026-07-16T00:05:00.000Z",
      assignmentVersion: "balanced-v1",
      dataProvenance: "human",
      responses: [
        {
          responseId: "00000000-0000-4000-8000-000000000001",
          trialId: "trial-001",
          shownLeftCandidateId: "laughloop-winner-1",
          shownRightCandidateId: "cand-0000000000000002",
          preference: "left",
          leftFitRating: 6,
          rightFitRating: 2,
          originalityChoice: "left",
          answeredAt: "2026-07-16T00:01:00.000Z",
        },
      ],
    };
    expect(StudyResponseExportSchema.safeParse(invalid).success).toBe(false);
  });

  it("accepts short opaque numeric trial IDs used by the frozen generator", () => {
    const manifest = structuredClone(SYNTHETIC_PREVIEW_MANIFEST);
    manifest.trials[0].trialId = "trial-01";
    expect(StudyManifestSchema.safeParse(manifest).success).toBe(true);
  });
});
