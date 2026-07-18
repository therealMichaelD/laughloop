import { createHmac } from "node:crypto";

import {
  PublicStudyPacketSchema,
  StudyKeySchema,
  StudyManifestSchema,
  type PublicStudyPacket,
  type StudyKey,
  type StudyManifest,
} from "@/lib/study/schemas";

function opaqueCandidateId(
  blindingSecret: string,
  studyVersion: string,
  trialId: string,
  canonicalCandidateId: string,
) {
  const digest = createHmac("sha256", blindingSecret)
    .update(`${studyVersion}\u0000${trialId}\u0000${canonicalCandidateId}`)
    .digest("hex")
    .slice(0, 16);
  return `cand-${digest}`;
}

function validateBlindingSecret(value: string) {
  if (value.trim().length < 32) {
    throw new Error("The private study blinding secret must contain at least 32 characters.");
  }
  return value;
}

function shouldReverseCandidates(
  blindingSecret: string,
  studyVersion: string,
  trialId: string,
) {
  const digest = createHmac("sha256", blindingSecret)
    .update(`${studyVersion}\u0000${trialId}\u0000candidate-order`)
    .digest();
  return (digest[0] & 1) === 1;
}

export function buildPublicStudyArtifacts(
  input: StudyManifest,
  blindingSecretInput: string,
): {
  publicPacket: PublicStudyPacket;
  studyKey: StudyKey;
} {
  const manifest = StudyManifestSchema.parse(input);
  const blindingSecret = validateBlindingSecret(blindingSecretInput);
  const approvedTrials =
    manifest.status === "approved"
      ? manifest.trials.filter(({ reviewStatus }) => reviewStatus === "approved")
      : [];

  const publicTrials = approvedTrials.map((trial) => {
    const sourceCandidates = [trial.candidateA, trial.candidateB] as const;
    const candidates = sourceCandidates.map((candidate) => ({
      candidateId: opaqueCandidateId(
        blindingSecret,
        manifest.studyVersion,
        trial.trialId,
        candidate.candidateId,
      ),
      jokeText: candidate.jokeText,
    })) as [
      { candidateId: string; jokeText: string },
      { candidateId: string; jokeText: string },
    ];
    return {
      trialId: trial.trialId,
      premise: trial.premise,
      audience: {
        id: trial.audienceSnapshot.id,
        name: trial.audienceSnapshot.name,
        venue: trial.audienceSnapshot.venue,
        relationship: trial.audienceSnapshot.relationship,
        topicFamiliarity: trial.audienceSnapshot.topicFamiliarity,
        tonePreferences: trial.audienceSnapshot.tonePreferences,
        edgeTolerance: trial.audienceSnapshot.edgeTolerance,
      },
      candidates: shouldReverseCandidates(
        blindingSecret,
        manifest.studyVersion,
        trial.trialId,
      )
        ? ([...candidates].reverse() as typeof candidates)
        : candidates,
    };
  });

  const publicPacket = PublicStudyPacketSchema.parse({
    schemaVersion: 1,
    studyVersion: manifest.studyVersion,
    title: manifest.title,
    trials: publicTrials,
  });

  const publicByTrial = new Map(
    publicPacket.trials.map((trial) => [trial.trialId, trial]),
  );
  const studyKey = StudyKeySchema.parse({
    schemaVersion: 1,
    studyVersion: manifest.studyVersion,
    trials: approvedTrials.map((trial) => {
      const publicTrial = publicByTrial.get(trial.trialId);
      if (!publicTrial) throw new Error(`Missing public trial ${trial.trialId}.`);
      const sourceCandidates = [trial.candidateA, trial.candidateB] as const;
      return {
        trialId: trial.trialId,
        comparisonKind: trial.comparisonKind,
        audienceId: trial.audienceId,
        candidates: sourceCandidates.map((candidate) => {
          const publicCandidateId = opaqueCandidateId(
            blindingSecret,
            manifest.studyVersion,
            trial.trialId,
            candidate.candidateId,
          );
          if (
            !publicTrial.candidates.some(
              ({ candidateId }) => candidateId === publicCandidateId,
            )
          ) {
            throw new Error(`Missing public candidate for ${candidate.candidateId}.`);
          }
          return {
            publicCandidateId,
            canonicalCandidateId: candidate.candidateId,
            source: candidate.source,
            predictedRank: candidate.predictedRank,
            estimatedFit: candidate.estimatedFit,
          };
        }),
      };
    }),
  });

  return { publicPacket, studyKey };
}

export function publicPacketContainsSourceLabels(packet: PublicStudyPacket) {
  return /laughloop|generic[_-]?baseline|predicted[_-]?rank|comparison[_-]?kind|mechanism|estimated[_-]?fit/i.test(
    JSON.stringify(packet.trials),
  );
}
