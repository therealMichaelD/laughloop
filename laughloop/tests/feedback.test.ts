import { describe, expect, it, vi } from "vitest";

import { AUDIENCE_PRESETS } from "@/lib/audience";
import {
  FEEDBACK_STORAGE_KEY,
  PARTICIPANT_STORAGE_KEY,
  buildFeedbackExport,
  createAnonymousParticipantId,
  getOrCreateParticipantId,
  loadFeedback,
  parseFeedbackRecords,
  saveFeedbackRecord,
} from "@/lib/client/feedback-store";
import type { HumanFeedbackRecord } from "@/lib/schemas";
import { candidateFixture } from "@/tests/fixtures";

class MemoryStorage {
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

const record: HumanFeedbackRecord = {
  id: "00000000-0000-4000-8000-000000000081",
  anonymousParticipantId: "participant-local",
  createdAt: "2026-07-16T12:00:00.000Z",
  audience: AUDIENCE_PRESETS["family-dinner"],
  premise: "An ordinary family premise",
  candidateId: candidateFixture[0].id,
  jokeVariant: "original",
  jokeText: candidateFixture[0].jokeText,
  predictedRank: 1,
  estimatedFit: 82,
  reactionRating: 4,
  wouldUse: true,
  predictionComparison: "matched",
  outcome: "laugh",
};

describe("local feedback storage and export", () => {
  it("round-trips valid records and ignores malformed records", () => {
    const raw = JSON.stringify([record, { id: "bad" }]);
    expect(parseFeedbackRecords(raw)).toEqual([record]);
    expect(parseFeedbackRecords("not json")).toEqual([]);
  });

  it("persists one anonymous participant ID", () => {
    vi.stubGlobal("crypto", { randomUUID: () => "participant-uuid" });
    const storage = new MemoryStorage();
    const first = getOrCreateParticipantId(storage);
    const second = getOrCreateParticipantId(storage);
    expect(first).toBe("participant-participant-uuid");
    expect(second).toBe(first);
    expect(storage.getItem(PARTICIPANT_STORAGE_KEY)).toBe(first);
    vi.unstubAllGlobals();
  });

  it("can create an in-memory participant ID when storage is unavailable", () => {
    vi.stubGlobal("crypto", { randomUUID: () => "fallback-uuid" });
    expect(createAnonymousParticipantId()).toBe("participant-fallback-uuid");
    vi.unstubAllGlobals();
  });

  it("prevents duplicate double-saves even with a new id and timestamp", () => {
    const storage = new MemoryStorage();
    const first = saveFeedbackRecord(storage, [], record);
    const duplicate = saveFeedbackRecord(storage, first.records, {
      ...record,
      id: "00000000-0000-4000-8000-000000000082",
      createdAt: "2026-07-16T12:01:00.000Z",
    });
    expect(first.duplicate).toBe(false);
    expect(duplicate.duplicate).toBe(true);
    expect(loadFeedback(storage)).toHaveLength(1);
    expect(storage.getItem(FEEDBACK_STORAGE_KEY)).toBeTruthy();
  });

  it("exports a versioned payload and excludes invalid records", () => {
    const exported = buildFeedbackExport(
      [record, { id: "bad" }],
      "2026-07-16T13:00:00.000Z",
    );
    expect(exported.schemaVersion).toBe(1);
    expect(exported.exportedAt).toBe("2026-07-16T13:00:00.000Z");
    expect(exported.records).toEqual([record]);
  });
});
