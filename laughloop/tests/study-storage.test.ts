import { describe, expect, it } from "vitest";

import { createBalancedAssignment } from "@/lib/study/assignment";
import { buildStudyResponseExport } from "@/lib/study/export";
import { buildPublicStudyArtifacts } from "@/lib/study/public-packet";
import {
  SYNTHETIC_PREVIEW_BLINDING_SECRET,
  SYNTHETIC_PREVIEW_MANIFEST,
} from "@/lib/study/preview-fixture";
import type { StudySession } from "@/lib/study/schemas";
import {
  loadOrCreateParticipantId,
  loadStudySession,
  saveStudySession,
  type StudyStorage,
} from "@/lib/study/storage";

class MemoryStorage implements StudyStorage {
  values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
}

const artifacts = buildPublicStudyArtifacts(
  SYNTHETIC_PREVIEW_MANIFEST,
  SYNTHETIC_PREVIEW_BLINDING_SECRET,
);
const participantId = "participant-000000000001";
const assignment = createBalancedAssignment({
  manifest: SYNTHETIC_PREVIEW_MANIFEST,
  ...artifacts,
  anonymousParticipantId: participantId,
  isSyntheticPreview: true,
});

function completeSession(): StudySession {
  return {
    schemaVersion: 1,
    studyVersion: assignment.studyVersion,
    assignmentVersion: assignment.assignmentVersion,
    anonymousParticipantId: participantId,
    isSyntheticPreview: true,
    startedAt: "2026-07-16T00:00:00.000Z",
    assignment,
    drafts: {},
    responses: assignment.trials.map((trial, index) => ({
      responseId: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      trialId: trial.trialId,
      shownLeftCandidateId: trial.candidates[0].candidateId,
      shownRightCandidateId: trial.candidates[1].candidateId,
      preference: "left",
      leftFitRating: 4,
      rightFitRating: 3,
      originalityChoice: "tie",
      answeredAt: `2026-07-16T00:0${index}:00.000Z`,
    })),
  };
}

describe("study local persistence and export", () => {
  it("creates one anonymous participant ID and reuses it", () => {
    const storage = new MemoryStorage();
    const first = loadOrCreateParticipantId(storage, "study-v1");
    expect(first).toMatch(/^participant-[0-9a-f]{12}$/);
    expect(loadOrCreateParticipantId(storage, "study-v1")).toBe(first);
    expect(loadOrCreateParticipantId(storage, "study-v2")).not.toBe(first);
  });

  it("round-trips partial drafts and removes corrupt or old sessions", () => {
    const storage = new MemoryStorage();
    const session = completeSession();
    session.responses = [];
    session.drafts[session.assignment.trials[0].trialId] = {
      preference: "left",
      optionalComment: "partial progress",
    };
    saveStudySession(storage, session);
    expect(loadStudySession(storage, session.studyVersion)?.drafts).toEqual(session.drafts);
    expect(loadStudySession(storage, "new-study-version")).toBeNull();

    storage.setItem("laughloop.study.responses.v1", "{not-json");
    expect(loadStudySession(storage, session.studyVersion)).toBeNull();
    expect(storage.getItem("laughloop.study.responses.v1")).toBeNull();
  });

  it("exports only a complete assignment with exact orientation and a preview marker", () => {
    const session = completeSession();
    const exported = buildStudyResponseExport(
      session,
      "2026-07-16T00:10:00.000Z",
    );
    expect(exported.responses).toHaveLength(8);
    expect(exported.dataProvenance).toBe("synthetic_preview");
    expect(exported).not.toHaveProperty("assignment");
    expect(JSON.stringify(exported)).not.toMatch(/generic_baseline|estimatedFit|promptVersion/);

    const tampered = completeSession();
    tampered.responses[0].shownLeftCandidateId =
      tampered.assignment.trials[1].candidates[0].candidateId;
    expect(() => buildStudyResponseExport(tampered)).toThrow(/orientation/i);
  });
});
