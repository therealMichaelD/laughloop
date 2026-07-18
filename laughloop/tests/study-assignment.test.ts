import { describe, expect, it } from "vitest";

import { createBalancedAssignment } from "@/lib/study/assignment";
import { buildPublicStudyArtifacts } from "@/lib/study/public-packet";
import {
  SYNTHETIC_PREVIEW_BLINDING_SECRET,
  SYNTHETIC_PREVIEW_MANIFEST,
} from "@/lib/study/preview-fixture";

const artifacts = buildPublicStudyArtifacts(
  SYNTHETIC_PREVIEW_MANIFEST,
  SYNTHETIC_PREVIEW_BLINDING_SECRET,
);

function assignment(participantNumber: number) {
  return createBalancedAssignment({
    ...artifacts,
    anonymousParticipantId: `participant-${participantNumber.toString(16).padStart(12, "0")}`,
    isSyntheticPreview: true,
  });
}

describe("deterministic balanced study assignment", () => {
  it("returns the same eight oriented trials for the same participant", () => {
    expect(assignment(1)).toEqual(assignment(1));
    expect(assignment(1).trials).toHaveLength(8);
  });

  it("selects six baseline and two predictor trials without duplicates", () => {
    const result = assignment(2);
    const manifestById = new Map(
      SYNTHETIC_PREVIEW_MANIFEST.trials.map((trial) => [trial.trialId, trial]),
    );
    const kinds = result.trials.map(
      ({ trialId }) => manifestById.get(trialId)?.comparisonKind,
    );
    expect(kinds.filter((kind) => kind === "baseline")).toHaveLength(6);
    expect(kinds.filter((kind) => kind === "predictor_validation")).toHaveLength(2);
    expect(new Set(result.trials.map(({ trialId }) => trialId)).size).toBe(8);
    expect(new Set(result.trials.map(({ audience }) => audience.id)).size).toBeGreaterThanOrEqual(3);
  });

  it("produces multiple trial/orientation assignments across participants", () => {
    const signatures = new Set(
      Array.from({ length: 30 }, (_, index) =>
        assignment(index + 1).trials
          .map(
            (trial) =>
              `${trial.trialId}:${trial.candidates.map(({ candidateId }) => candidateId).join(",")}`,
          )
          .join("|"),
      ),
    );
    expect(signatures.size).toBeGreaterThan(10);

    const firstSourceOrientations = new Set<string>();
    const sourceByPublicId = new Map(
      artifacts.studyKey.trials.flatMap((trial) =>
        trial.candidates.map((candidate) => [candidate.publicCandidateId, candidate.source] as const),
      ),
    );
    for (let index = 1; index <= 30; index += 1) {
      const firstBaseline = assignment(index).trials.find((trial) => {
        const key = artifacts.studyKey.trials.find(({ trialId }) => trialId === trial.trialId);
        return key?.comparisonKind === "baseline";
      });
      if (firstBaseline) {
        firstSourceOrientations.add(
          sourceByPublicId.get(firstBaseline.candidates[0].candidateId) ?? "unknown",
        );
      }
    }
    expect(firstSourceOrientations).toEqual(new Set(["laughloop", "generic_baseline"]));
  });
});
