import { describe, expect, it } from "vitest";

import {
  SESSION_CACHE_SCHEMA_VERSION,
  buildSessionCacheKey,
  readSessionCache,
  writeSessionCache,
} from "@/lib/client/session-cache";
import { GenerateResponseSchema } from "@/lib/schemas";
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

const response = {
  requestId: "00000000-0000-4000-8000-000000000099",
  model: "gemma-4-26b-a4b-it",
  durationMs: 12,
  source: "live" as const,
  candidates: candidateFixture,
};

describe("versioned session cache", () => {
  it("builds the same key for stable object-key ordering", () => {
    const left = buildSessionCacheKey({
      operation: "writer",
      model: "gemma",
      promptVersion: "writer-v1",
      payload: { premise: " hello ", audience: { name: "Room", id: "a" } },
      settings: { temperature: 0.9 },
    });
    const right = buildSessionCacheKey({
      settings: { temperature: 0.9 },
      payload: { audience: { id: "a", name: "Room" }, premise: "hello" },
      promptVersion: "writer-v1",
      model: "gemma",
      operation: "writer",
    });
    expect(left).toBe(right);
  });

  it("changes the key when meaningful input changes", () => {
    const base = {
      operation: "writer" as const,
      model: "gemma",
      promptVersion: "writer-v1",
      settings: { temperature: 0.9 },
    };
    expect(
      buildSessionCacheKey({ ...base, payload: { premise: "one" } }),
    ).not.toBe(
      buildSessionCacheKey({ ...base, payload: { premise: "two" } }),
    );
  });

  it("round-trips only schema-valid current-version values", () => {
    const storage = new MemoryStorage();
    const key = "cache-key";
    expect(writeSessionCache(storage, key, response)).toBe(true);
    expect(readSessionCache(storage, key, GenerateResponseSchema)).toEqual(response);

    storage.setItem(
      key,
      JSON.stringify({
        schemaVersion: SESSION_CACHE_SCHEMA_VERSION - 1,
        value: response,
      }),
    );
    expect(readSessionCache(storage, key, GenerateResponseSchema)).toBeUndefined();
    expect(storage.getItem(key)).toBeNull();
  });

  it("quarantines malformed cached responses", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      "bad",
      JSON.stringify({ schemaVersion: 1, value: { candidates: [] } }),
    );
    expect(
      readSessionCache(storage, "bad", GenerateResponseSchema),
    ).toBeUndefined();
  });
});
