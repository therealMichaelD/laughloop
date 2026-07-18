import {
  ASSIGNMENT_VERSION,
  PREDICTOR_TRIALS_PER_ASSIGNMENT,
  PRIMARY_TRIALS_PER_ASSIGNMENT,
} from "@/lib/study/config";
import {
  PublicStudyPacketSchema,
  StudyAssignmentSchema,
  StudyKeySchema,
  type PublicStudyTrial,
  type StudyAssignment,
  type StudyKey,
} from "@/lib/study/schemas";

function seedFrom(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  return () => {
    let value = (seed += 0x6d2b79f5);
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function shuffle<T>(items: T[], random: () => number) {
  const output = [...items];
  for (let index = output.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [output[index], output[swap]] = [output[swap], output[index]];
  }
  return output;
}

function selectWithAudienceCoverage(
  trials: StudyKey["trials"],
  count: number,
  random: () => number,
  blockedCells: Set<string>,
  cellForTrial: (trialId: string, audienceId: string) => string,
) {
  const available = trials.filter(
    (trial) => !blockedCells.has(cellForTrial(trial.trialId, trial.audienceId)),
  );
  const groups = new Map<string, typeof available>();
  for (const trial of shuffle(available, random)) {
    const group = groups.get(trial.audienceId) ?? [];
    group.push(trial);
    groups.set(trial.audienceId, group);
  }

  const audienceIds = shuffle([...groups.keys()], random);
  const selected: typeof available = [];
  while (selected.length < count) {
    let added = false;
    for (const audienceId of audienceIds) {
      const candidate = groups.get(audienceId)?.shift();
      if (!candidate) continue;
      selected.push(candidate);
      added = true;
      if (selected.length === count) break;
    }
    if (!added) break;
  }
  return selected;
}

export function createBalancedAssignment(input: {
  publicPacket: unknown;
  studyKey: StudyKey;
  anonymousParticipantId: string;
  isSyntheticPreview?: boolean;
}): StudyAssignment {
  const publicPacket = PublicStudyPacketSchema.parse(input.publicPacket);
  const studyKey = StudyKeySchema.parse(input.studyKey);
  if (publicPacket.studyVersion !== studyKey.studyVersion) {
    throw new Error("Public packet and private source key versions differ.");
  }

  const primary = studyKey.trials.filter(
    ({ comparisonKind }) => comparisonKind === "baseline",
  );
  const predictor = studyKey.trials.filter(
    ({ comparisonKind }) => comparisonKind === "predictor_validation",
  );
  if (primary.length < PRIMARY_TRIALS_PER_ASSIGNMENT) {
    throw new Error("The study is awaiting enough approved baseline trials.");
  }
  if (predictor.length < PREDICTOR_TRIALS_PER_ASSIGNMENT) {
    throw new Error("The study is awaiting enough approved predictor trials.");
  }

  const random = mulberry32(
    seedFrom(
      `${publicPacket.studyVersion}:${input.anonymousParticipantId}:${ASSIGNMENT_VERSION}`,
    ),
  );
  const publicById = new Map(
    publicPacket.trials.map((trial) => [trial.trialId, trial]),
  );
  const cellForTrial = (trialId: string, audienceId: string) => {
    const publicTrial = publicById.get(trialId);
    if (!publicTrial) {
      throw new Error(`Private trial ${trialId} is missing from the public packet.`);
    }
    return `${publicTrial.premise}:${audienceId}`;
  };
  const selectedPrimary = selectWithAudienceCoverage(
    primary,
    PRIMARY_TRIALS_PER_ASSIGNMENT,
    random,
    new Set(),
    cellForTrial,
  );
  const blockedCells = new Set(
    selectedPrimary.map(({ trialId, audienceId }) =>
      cellForTrial(trialId, audienceId),
    ),
  );
  let selectedPredictor = selectWithAudienceCoverage(
    predictor,
    PREDICTOR_TRIALS_PER_ASSIGNMENT,
    random,
    blockedCells,
    cellForTrial,
  );
  if (selectedPredictor.length < PREDICTOR_TRIALS_PER_ASSIGNMENT) {
    selectedPredictor = selectWithAudienceCoverage(
      predictor,
      PREDICTOR_TRIALS_PER_ASSIGNMENT,
      random,
      new Set(),
      cellForTrial,
    );
  }

  const selected = shuffle(
    [...selectedPrimary, ...selectedPredictor],
    random,
  );
  const assignedTrials = selected.map((trial) => {
    const publicTrial = publicById.get(trial.trialId);
    if (!publicTrial) {
      throw new Error(`Approved trial ${trial.trialId} is missing from the packet.`);
    }
    const candidates =
      random() < 0.5
        ? publicTrial.candidates
        : ([...publicTrial.candidates].reverse() as PublicStudyTrial["candidates"]);
    return { ...publicTrial, candidates };
  });

  return StudyAssignmentSchema.parse({
    schemaVersion: 1,
    studyVersion: publicPacket.studyVersion,
    assignmentVersion: ASSIGNMENT_VERSION,
    anonymousParticipantId: input.anonymousParticipantId,
    isSyntheticPreview: input.isSyntheticPreview ?? false,
    trials: assignedTrials,
  });
}
