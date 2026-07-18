export const STUDY_SCHEMA_VERSION = 1 as const;
export const STUDY_VERSION = "laughloop-day3-v1";
export const PROTOCOL_VERSION = "1.0";
export const ASSIGNMENT_VERSION = "balanced-v1";

export const PRIMARY_TRIALS_PER_ASSIGNMENT = 6;
export const PREDICTOR_TRIALS_PER_ASSIGNMENT = 2;
export const TOTAL_TRIALS_PER_ASSIGNMENT =
  PRIMARY_TRIALS_PER_ASSIGNMENT + PREDICTOR_TRIALS_PER_ASSIGNMENT;

export const MIN_PRIMARY_TRIALS = 12;
export const MIN_PREDICTOR_TRIALS = 6;
export const MIN_FINAL_PRIMARY_COMPARISONS = 60;

export const STUDY_STORAGE_KEYS = {
  participant: "laughloop.study.participant.v1",
  session: "laughloop.study.responses.v1",
} as const;

export const STUDY_PROMPT_VERSIONS = {
  genericBaseline: "generic-baseline-v1",
} as const;

export const GENERIC_BASELINE_SETTINGS = {
  temperature: 0.9,
  topP: 0.9,
  maxOutputTokens: 900,
} as const;
