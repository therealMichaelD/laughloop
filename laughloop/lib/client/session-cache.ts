import type { ZodType } from "zod";

export const SESSION_CACHE_SCHEMA_VERSION = 1;
const CACHE_PREFIX = "laughloop.session.v1";

export type CacheOperation = "writer" | "evaluator" | "rewriter";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, child]) => child !== undefined)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, child]) => [key, canonicalize(child)]),
    );
  }
  return typeof value === "string" ? value.trim() : value;
}

export function stableStringify(value: unknown) {
  return JSON.stringify(canonicalize(value));
}

function fnv1a(value: string) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function buildSessionCacheKey(input: {
  operation: CacheOperation;
  model: string;
  promptVersion: string;
  payload: unknown;
  settings: unknown;
}) {
  const canonical = stableStringify({
    schemaVersion: SESSION_CACHE_SCHEMA_VERSION,
    ...input,
  });
  return `${CACHE_PREFIX}.${input.operation}.${fnv1a(canonical)}`;
}

export function readSessionCache<T>(
  storage: StorageLike,
  key: string,
  schema: ZodType<T>,
) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return undefined;
    const wrapper = JSON.parse(raw) as {
      schemaVersion?: unknown;
      value?: unknown;
    };
    if (wrapper.schemaVersion !== SESSION_CACHE_SCHEMA_VERSION) {
      storage.removeItem(key);
      return undefined;
    }
    const parsed = schema.safeParse(wrapper.value);
    if (!parsed.success) {
      storage.removeItem(key);
      return undefined;
    }
    return parsed.data;
  } catch {
    try {
      storage.removeItem(key);
    } catch {
      // Corrupted or unavailable session storage should never block a live call.
    }
    return undefined;
  }
}

export function writeSessionCache(
  storage: StorageLike,
  key: string,
  value: unknown,
) {
  try {
    storage.setItem(
      key,
      JSON.stringify({
        schemaVersion: SESSION_CACHE_SCHEMA_VERSION,
        value,
      }),
    );
    return true;
  } catch {
    return false;
  }
}
