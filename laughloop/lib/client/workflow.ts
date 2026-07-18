import type { ZodType } from "zod";

import type {
  AudienceProfile,
  AudienceSelection,
  EvaluateResponse,
  GenerateResponse,
  RewriteOperation,
  RewriteResult,
} from "@/lib/schemas";
import type {
  RunPair,
  RunSlot,
  RunSource,
} from "@/lib/run";

// One initial model response plus the single allowed structured-output repair.
const REQUEST_TIMEOUT_MS = 98_000;

export type BusyState = {
  slot: RunSlot;
  stage: "generating" | "evaluating" | "rewriting";
};

export type RewriteState = {
  slot: RunSlot;
  candidateId: string;
  operation: RewriteOperation;
  status: "loading" | "ready" | "error";
  result?: RewriteResult;
  editedText?: string;
  source?: RunSource;
  error?: string;
};

export type WorkspaceSnapshot = {
  premise: string;
  primarySelection: AudienceSelection;
  comparisonSelection: AudienceSelection;
  runs: RunPair;
  generationErrors: Partial<Record<RunSlot, string>>;
  comparisonOpen: boolean;
  selectedCandidates: Partial<Record<RunSlot, string>>;
  rewriteTargetSlot: RunSlot;
  rewriteState?: RewriteState;
};

class RequestError extends Error {}

export async function postJson<T>(
  path: string,
  body: unknown,
  schema: ZodType<T>,
) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const message =
        payload &&
        typeof payload === "object" &&
        "error" in payload &&
        payload.error &&
        typeof payload.error === "object" &&
        "message" in payload.error &&
        typeof payload.error.message === "string"
          ? payload.error.message
          : "The request could not be completed.";
      throw new RequestError(message);
    }

    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      throw new RequestError(
        "The server returned an invalid response. Your existing work is still here.",
      );
    }
    return parsed.data;
  } catch (error) {
    if (error instanceof RequestError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new RequestError(
        "The request timed out. Your premise and existing results are still here.",
      );
    }
    throw new RequestError(
      "Could not reach the LaughLoop server. Check that it is running and try again.",
    );
  } finally {
    window.clearTimeout(timeout);
  }
}

export function responseSource(
  source: GenerateResponse["source"] | EvaluateResponse["source"],
  fromCache: boolean,
): RunSource {
  return fromCache
    ? "session_cache"
    : source === "golden_demo"
      ? "golden_demo"
      : "live";
}

export function sameAudience(
  left: AudienceProfile,
  right: AudienceProfile,
) {
  return JSON.stringify(left) === JSON.stringify(right);
}
