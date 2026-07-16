import type { ApiErrorCode } from "@/lib/server/errors";

export type ModelStage = "writer" | "evaluator";

type DevelopmentRequestLog = {
  requestId: string;
  stage: ModelStage;
  durationMs: number;
  success: boolean;
  errorCode: ApiErrorCode | "OK";
};

const LOG_PREFIX = "[laughloop:model-request]";

export function logDevelopmentRequest(entry: DevelopmentRequestLog) {
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  console.info(LOG_PREFIX, JSON.stringify(entry));
}

