import {
  FeedbackExportSchema,
  HumanFeedbackRecordSchema,
  type HumanFeedbackRecord,
} from "@/lib/schemas";
import { stableStringify } from "@/lib/client/session-cache";

export const FEEDBACK_STORAGE_KEY = "laughloop.feedback.v1";
export const PARTICIPANT_STORAGE_KEY = "laughloop.participant.v1";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function parseFeedbackRecords(raw: string | null) {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.flatMap((record) => {
      const parsed = HumanFeedbackRecordSchema.safeParse(record);
      return parsed.success ? [parsed.data] : [];
    });
  } catch {
    return [];
  }
}

export function loadFeedback(storage: StorageLike) {
  try {
    return parseFeedbackRecords(storage.getItem(FEEDBACK_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function createAnonymousParticipantId() {
  return `participant-${crypto.randomUUID()}`;
}

export function getOrCreateParticipantId(storage: StorageLike) {
  const existing = storage.getItem(PARTICIPANT_STORAGE_KEY)?.trim();
  if (existing) return existing;
  const participantId = createAnonymousParticipantId();
  storage.setItem(PARTICIPANT_STORAGE_KEY, participantId);
  return participantId;
}

function feedbackFingerprint(record: HumanFeedbackRecord) {
  const comparable = Object.fromEntries(
    Object.entries(record).filter(
      ([key]) => key !== "id" && key !== "createdAt",
    ),
  );
  return stableStringify(comparable);
}

export function saveFeedbackRecord(
  storage: StorageLike,
  records: HumanFeedbackRecord[],
  record: HumanFeedbackRecord,
) {
  const parsed = HumanFeedbackRecordSchema.parse(record);
  const fingerprint = feedbackFingerprint(parsed);
  if (records.some((existing) => feedbackFingerprint(existing) === fingerprint)) {
    return { records, duplicate: true };
  }
  const next = [...records, parsed];
  storage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
  return { records: next, duplicate: false };
}

export function clearFeedback(storage: StorageLike) {
  storage.removeItem(FEEDBACK_STORAGE_KEY);
}

export function buildFeedbackExport(
  records: unknown[],
  exportedAt = new Date().toISOString(),
) {
  const validRecords = records.flatMap((record) => {
    const parsed = HumanFeedbackRecordSchema.safeParse(record);
    return parsed.success ? [parsed.data] : [];
  });
  return FeedbackExportSchema.parse({
    schemaVersion: 1,
    exportedAt,
    records: validRecords,
  });
}

export function feedbackExportFilename(now = new Date()) {
  return `laughloop-feedback-${now.toISOString().slice(0, 10)}.json`;
}
