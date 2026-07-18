import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import { resolveAudience } from "@/lib/audience";
import { RewriteRequestSchema, RewriteResponseSchema } from "@/lib/schemas";
import {
  errorResponseHeaders,
  invalidRequest,
  toErrorResponse,
} from "@/lib/server/errors";
import { getGemmaModel } from "@/lib/server/gemma";
import { resolveGoldenRewrite } from "@/lib/server/golden-cases";
import { logDevelopmentRequest } from "@/lib/server/observability";
import {
  consumePublicGemmaRequest,
  PublicRateLimitError,
  rateLimitHeaders,
  type RateLimitDecision,
} from "@/lib/server/rate-limit";
import { rewriteCandidate } from "@/lib/server/rewriter";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const startedAt = Date.now();
  const requestId = randomUUID();
  let source: "live" | "golden_demo" = "live";
  let responseModel = getGemmaModel();
  let rateLimit: RateLimitDecision | undefined;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw invalidRequest("Send a valid JSON request body.");
    }

    const input = RewriteRequestSchema.parse(body);
    if (input.mode === "live") {
      rateLimit = consumePublicGemmaRequest(request);
    }
    const audience = resolveAudience(input.audience);
    source = input.mode === "demo" ? "golden_demo" : "live";
    const rewrite =
      input.mode === "demo"
        ? (() => {
            const resolved = resolveGoldenRewrite({
              premise: input.premise,
              audience,
              candidate: input.candidate,
              operation: input.operation,
            });
            responseModel = resolved.goldenCase.model;
            return resolved.rewrite.result;
          })()
        : await rewriteCandidate({
            premise: input.premise,
            audience,
            candidate: input.candidate,
            evaluation: input.evaluation,
            operation: input.operation,
            preserveLines: input.preserveLines,
            maxWords: input.maxWords,
          });
    const durationMs = Date.now() - startedAt;
    const response = RewriteResponseSchema.parse({
      requestId,
      model: responseModel,
      durationMs,
      source,
      rewrite,
    });

    logDevelopmentRequest({
      requestId,
      stage: "rewriter",
      durationMs,
      success: true,
      errorCode: "OK",
      source,
      model: responseModel,
    });

    return NextResponse.json(response, {
      headers: rateLimitHeaders(rateLimit),
    });
  } catch (error) {
    const { status, body } = toErrorResponse(error);
    logDevelopmentRequest({
      requestId,
      stage: "rewriter",
      durationMs: Date.now() - startedAt,
      success: false,
      errorCode: body.error.code,
      source,
      model: responseModel,
    });
    const rejectedDecision =
      error instanceof PublicRateLimitError ? error.decision : rateLimit;
    return NextResponse.json(body, {
      status,
      headers: {
        ...rateLimitHeaders(rejectedDecision),
        ...errorResponseHeaders(error),
      },
    });
  }
}
