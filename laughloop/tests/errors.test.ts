import { describe, expect, it } from "vitest";

import { providerError, toErrorResponse } from "@/lib/server/errors";

describe("safe provider error handling", () => {
  it("maps rate limits to a retryable 429 without provider details", () => {
    const error = providerError(
      new Error("429 quota exhausted for secret project internal-name"),
    );
    const response = toErrorResponse(error);

    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe("MODEL_RATE_LIMITED");
    expect(response.body.error.retryable).toBe(true);
    expect(response.body.error.message).not.toContain("internal-name");
  });

  it("maps timeout failures to a retryable 504", () => {
    const response = toErrorResponse(providerError(new Error("request timeout")));
    expect(response.status).toBe(504);
    expect(response.body.error.code).toBe("MODEL_TIMEOUT");
    expect(response.body.error.retryable).toBe(true);
  });

  it("maps unknown provider failures to a safe 502", () => {
    const response = toErrorResponse(
      providerError(new Error("sensitive provider trace")),
    );
    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe("MODEL_UNAVAILABLE");
    expect(response.body.error.message).not.toContain("sensitive provider trace");
  });
});
