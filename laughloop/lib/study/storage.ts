import {
  StudySessionSchema,
  type StudySession,
} from "@/lib/study/schemas";
import { STUDY_STORAGE_KEYS } from "@/lib/study/config";

export type StudyStorage = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;

function randomHex(bytes: number) {
  const values = new Uint8Array(bytes);
  crypto.getRandomValues(values);
  return [...values].map((value) => value.toString(16).padStart(2, "0")).join("");
}

export function createAnonymousParticipantId() {
  return `participant-${randomHex(6)}`;
}

export function loadOrCreateParticipantId(
  storage: StudyStorage,
  studyVersion: string,
) {
  let participants: Record<string, string> = {};
  const stored = storage.getItem(STUDY_STORAGE_KEYS.participant);
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as unknown;
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "schemaVersion" in parsed &&
        parsed.schemaVersion === 1 &&
        "participants" in parsed &&
        typeof parsed.participants === "object" &&
        parsed.participants !== null
      ) {
        participants = Object.fromEntries(
          Object.entries(parsed.participants).filter(
            ([version, participantId]) =>
              version.length > 0 &&
              typeof participantId === "string" &&
              /^participant-[0-9a-f]{12}$/.test(participantId),
          ),
        );
      }
    } catch {
      participants = {};
    }
  }
  const existing = participants[studyVersion];
  if (existing) return existing;
  const participantId = createAnonymousParticipantId();
  storage.setItem(
    STUDY_STORAGE_KEYS.participant,
    JSON.stringify({
      schemaVersion: 1,
      participants: { ...participants, [studyVersion]: participantId },
    }),
  );
  return participantId;
}

export function loadStudySession(
  storage: StudyStorage,
  studyVersion: string,
): StudySession | null {
  const raw = storage.getItem(STUDY_STORAGE_KEYS.session);
  if (!raw) return null;
  try {
    const parsed = StudySessionSchema.parse(JSON.parse(raw));
    if (parsed.studyVersion !== studyVersion) {
      storage.removeItem(STUDY_STORAGE_KEYS.session);
      return null;
    }
    return parsed;
  } catch {
    storage.removeItem(STUDY_STORAGE_KEYS.session);
    return null;
  }
}

export function saveStudySession(storage: StudyStorage, session: StudySession) {
  const parsed = StudySessionSchema.parse(session);
  storage.setItem(STUDY_STORAGE_KEYS.session, JSON.stringify(parsed));
  return parsed;
}

export function clearStudySession(storage: StudyStorage) {
  storage.removeItem(STUDY_STORAGE_KEYS.session);
}
