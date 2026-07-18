import { beforeAll, describe, expect, it, vi } from "vitest";

import {
  errorResponseHeaders,
  toErrorResponse,
} from "@/lib/server/errors";

vi.mock("server-only", () => ({}));

type RateLimitModule = typeof import("@/lib/server/rate-limit");
let rateLimit: RateLimitModule;

beforeAll(async () => {
  rateLimit = await import("@/lib/server/rate-limit");
});

describe("fixed-window public model limiter", () => {
  it("allows the configured budget, rejects overflow, and resets exactly", () => {
    const limiter = new rateLimit.FixedWindowRateLimiter({
      limit: 2,
      windowMs: 1_000,
      maxBuckets: 100,
    });

    expect(limiter.take("client-a", 100)).toMatchObject({
      allowed: true,
      remaining: 1,
      resetAtMs: 1_100,
    });
    expect(limiter.take("client-a", 500)).toMatchObject({
      allowed: true,
      remaining: 0,
      retryAfterSeconds: 1,
    });
    expect(limiter.take("client-a", 900)).toMatchObject({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 1,
    });
    expect(limiter.take("client-a", 1_100)).toMatchObject({
      allowed: true,
      remaining: 1,
      resetAtMs: 2_100,
    });
  });

  it("keeps separate hashed client buckets and does not expose the address", () => {
    const leftRequest = new Request("https://laughloop.test/api/generate", {
      headers: {
        "x-vercel-forwarded-for": "203.0.113.1, 198.51.100.2",
      },
    });
    const rightRequest = new Request("https://laughloop.test/api/generate", {
      headers: { "x-vercel-forwarded-for": "203.0.113.2" },
    });

    const leftKey = rateLimit.getRateLimitKey(leftRequest);
    const rightKey = rateLimit.getRateLimitKey(rightRequest);

    expect(leftKey).not.toBe(rightKey);
    expect(leftKey).not.toContain("203.0.113.1");
    expect(leftKey).toMatch(/^[A-Za-z0-9_-]{40,}$/);
  });

  it("uses safe bounded defaults when environment overrides are invalid", () => {
    expect(
      rateLimit.readRateLimitPolicy({
        PUBLIC_RATE_LIMIT_MAX: "-10",
        PUBLIC_RATE_LIMIT_WINDOW_MS: "not-a-number",
      }),
    ).toMatchObject({
      limit: 24,
      windowMs: 600_000,
    });

    expect(
      rateLimit.readRateLimitPolicy({
        PUBLIC_RATE_LIMIT_MAX: "999999",
        PUBLIC_RATE_LIMIT_WINDOW_MS: "9999999999",
      }),
    ).toMatchObject({
      limit: 1_000,
      windowMs: 86_400_000,
    });
  });

  it("returns standard budget metadata without private identifiers", () => {
    expect(
      rateLimit.rateLimitHeaders({
        allowed: true,
        limit: 24,
        remaining: 20,
        resetAtMs: 1_000,
        retryAfterSeconds: 42,
      }),
    ).toEqual({
      "RateLimit-Limit": "24",
      "RateLimit-Remaining": "20",
      "RateLimit-Reset": "42",
    });
  });

  it("returns a distinct safe 429 with an exact retry delay", () => {
    const error = new rateLimit.PublicRateLimitError({
      allowed: false,
      limit: 24,
      remaining: 0,
      resetAtMs: 42_000,
      retryAfterSeconds: 42,
    });

    expect(toErrorResponse(error)).toMatchObject({
      status: 429,
      body: {
        error: {
          code: "PUBLIC_RATE_LIMITED",
          retryable: true,
        },
      },
    });
    expect(errorResponseHeaders(error)).toEqual({ "Retry-After": "42" });
  });
});
