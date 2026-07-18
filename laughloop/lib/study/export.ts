import {
  StudyResponseExportSchema,
  StudySessionSchema,
  type StudyResponseExport,
  type StudySession,
} from "@/lib/study/schemas";

export function buildStudyResponseExport(
  input: StudySession,
  completedAt = new Date().toISOString(),
): StudyResponseExport {
  const session = StudySessionSchema.parse(input);
  const byTrial = new Map(session.responses.map((response) => [response.trialId, response]));
  if (byTrial.size !== session.assignment.trials.length) {
    throw new Error("Every assigned trial must have one complete response before export.");
  }
  for (const trial of session.assignment.trials) {
    const response = byTrial.get(trial.trialId);
    if (!response) throw new Error(`Missing response for ${trial.trialId}.`);
    const expected = trial.candidates.map(({ candidateId }) => candidateId);
    if (
      response.shownLeftCandidateId !== expected[0] ||
      response.shownRightCandidateId !== expected[1]
    ) {
      throw new Error(`Stored orientation does not match ${trial.trialId}.`);
    }
  }

  return StudyResponseExportSchema.parse({
    schemaVersion: 1,
    studyVersion: session.studyVersion,
    anonymousParticipantId: session.anonymousParticipantId,
    startedAt: session.startedAt,
    completedAt,
    assignmentVersion: session.assignmentVersion,
    dataProvenance: session.isSyntheticPreview ? "synthetic_preview" : "human",
    responses: session.responses,
  });
}

export function studyExportFilename(exported: StudyResponseExport) {
  const date = exported.completedAt.slice(0, 10);
  const shortId = exported.anonymousParticipantId.replace("participant-", "");
  return `laughloop-study-${date}-participant-${shortId}.json`;
}
