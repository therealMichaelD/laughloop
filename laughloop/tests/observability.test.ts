import { afterEach, describe, expect, it, vi } from "vitest";

import { logDevelopmentRequest } from "@/lib/server/observability";

describe("development request observability", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("logs only the approved safe request fields in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    logDevelopmentRequest({
      requestId: "request-safe-id",
      stage: "writer",
      durationMs: 321,
      success: false,
      errorCode: "INVALID_REQUEST",
    });

    expect(info).toHaveBeenCalledOnce();
    expect(info.mock.calls[0][0]).toBe("[laughloop:model-request]");
    expect(JSON.parse(String(info.mock.calls[0][1]))).toEqual({
      requestId: "request-safe-id",
      stage: "writer",
      durationMs: 321,
      success: false,
      errorCode: "INVALID_REQUEST",
    });
  });

  it("does not emit request logs outside development", () => {
    vi.stubEnv("NODE_ENV", "production");
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    logDevelopmentRequest({
      requestId: "request-safe-id",
      stage: "evaluator",
      durationMs: 99,
      success: true,
      errorCode: "OK",
    });

    expect(info).not.toHaveBeenCalled();
  });
});

