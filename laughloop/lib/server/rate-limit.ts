import "server-only";

import { createHash } from "node:crypto";

import { AppError } from "@/lib/server/errors";

export type RateLimitPolicy = {
  limit: number;
  windowMs: number;
  maxBuckets: number;
};

export type RateLimitDecision = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
  retryAfterSeconds: number;
};

type RateLimitBucket = {
  count: number;
  resetAtMs: number;
};

const DEFAULT_POLICY: RateLimitPolicy = {
  limit: 24,
  windowMs: 10 * 60 * 1_000,
  maxBuckets: 10_000,
};

function positiveInteger(
  value: string | undefined,
  fallback: number,
  maximum: number,
) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0
    ? Math.min(parsed, maximum)
    : fallback;
}

export function readRateLimitPolicy(
  environment: Readonly<Record<string, string | undefined>> = process.env,
): RateLimitPolicy {
  return {
    limit: positiveInteger(
      environment.PUBLIC_RATE_LIMIT_MAX,
      DEFAULT_POLICY.limit,
      1_000,
    ),
    windowMs: positiveInteger(
      environment.PUBLIC_RATE_LIMIT_WINDOW_MS,
      DEFAULT_POLICY.windowMs,
      24 * 60 * 60 * 1_000,
    ),
    maxBuckets: DEFAULT_POLICY.maxBuckets,
  };
}

export class FixedWindowRateLimiter {
  private readonly buckets = new Map<string, RateLimitBucket>();

  constructor(private readonly policy: RateLimitPolicy) {
    if (
      !Number.isSafeInteger(policy.limit) ||
      policy.limit <= 0 ||
      !Number.isSafeInteger(policy.windowMs) ||
      policy.windowMs <= 0 ||
      !Number.isSafeInteger(policy.maxBuckets) ||
      policy.maxBuckets <= 0
    ) {
      throw new TypeError("Rate-limit policy values must be positive integers.");
    }
  }

  take(key: string, nowMs = Date.now()): RateLimitDecision {
    let bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAtMs <= nowMs) {
      this.makeRoom(nowMs);
      bucket = {
        count: 0,
        resetAtMs: nowMs + this.policy.windowMs,
      };
      this.buckets.set(key, bucket);
    }

    const allowed = bucket.count < this.policy.limit;
    if (allowed) {
      bucket.count += 1;
    }

    return {
      allowed,
      limit: this.policy.limit,
      remaining: Math.max(0, this.policy.limit - bucket.count),
      resetAtMs: bucket.resetAtMs,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((bucket.resetAtMs - nowMs) / 1_000),
      ),
    };
  }

  private makeRoom(nowMs: number) {
    if (this.buckets.size < this.policy.maxBuckets) return;

    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAtMs <= nowMs) {
        this.buckets.delete(key);
      }
    }

    while (this.buckets.size >= this.policy.maxBuckets) {
      const oldestKey = this.buckets.keys().next().value;
      if (typeof oldestKey !== "string") break;
      this.buckets.delete(oldestKey);
    }
  }
}

function firstForwardedAddress(value: string | null) {
  const candidate = value?.split(",")[0]?.trim();
  return candidate ? candidate.slice(0, 128) : undefined;
}

export function getRateLimitKey(request: Request) {
  const address =
    firstForwardedAddress(request.headers.get("x-vercel-forwarded-for")) ??
    firstForwardedAddress(request.headers.get("x-forwarded-for")) ??
    firstForwardedAddress(request.headers.get("x-real-ip")) ??
    "unknown-client";

  return createHash("sha256")
    .update(`laughloop-public-v1:${address}`)
    .digest("base64url");
}

type RateLimitGlobal = typeof globalThis & {
  __laughloopPublicRateLimiter?: FixedWindowRateLimiter;
};

function getPublicRateLimiter() {
  const shared = globalThis as RateLimitGlobal;
  shared.__laughloopPublicRateLimiter ??= new FixedWindowRateLimiter(
    readRateLimitPolicy(),
  );
  return shared.__laughloopPublicRateLimiter;
}

export class PublicRateLimitError extends AppError {
  constructor(public readonly decision: RateLimitDecision) {
    super(
      "PUBLIC_RATE_LIMITED",
      429,
      `This public demo has reached its request limit for your network. The reviewed offline replay is still available; retry in ${decision.retryAfterSeconds} seconds.`,
      true,
      { retryAfterSeconds: decision.retryAfterSeconds },
    );
    this.name = "PublicRateLimitError";
  }
}

export function consumePublicGemmaRequest(request: Request) {
  const decision = getPublicRateLimiter().take(getRateLimitKey(request));
  if (!decision.allowed) {
    throw new PublicRateLimitError(decision);
  }
  return decision;
}

export function rateLimitHeaders(
  decision?: RateLimitDecision,
): Record<string, string> {
  if (!decision) return {};

  return {
    "RateLimit-Limit": String(decision.limit),
    "RateLimit-Remaining": String(decision.remaining),
    "RateLimit-Reset": String(decision.retryAfterSeconds),
  };
}
