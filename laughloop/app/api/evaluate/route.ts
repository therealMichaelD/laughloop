import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import { NYC_TECH_MEETUP_AUDIENCE } from "@/lib/audience";
import {
  EvaluateRequestSchema,
  EvaluateResponseSchema,
} from "@/lib/schemas";
import { evaluateCandidates } from "@/lib/server/evaluator";
import { invalidRequest, toErrorResponse } from "@/lib/server/errors";
import { getGemmaModel } from "@/lib/server/gemma";
import { logDevelopmentRequest } from "@/lib/server/observability";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const startedAt = Date.now();
  const requestId = randomUUID();

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw invalidRequest("Send a valid JSON request body.");
    }

    const input = EvaluateRequestSchema.parse(body);
    const evaluations = await evaluateCandidates(
      input.premise,
      NYC_TECH_MEETUP_AUDIENCE,
      input.candidates,
    );
    const durationMs = Date.now() - startedAt;
    const response = EvaluateResponseSchema.parse({
      requestId,
      model: getGemmaModel(),
      durationMs,
      evaluations,
    });

    logDevelopmentRequest({
      requestId,
      stage: "evaluator",
      durationMs,
      success: true,
      errorCode: "OK",
    });

    return NextResponse.json(response);
  } catch (error) {
    const { status, body } = toErrorResponse(error);
    logDevelopmentRequest({
      requestId,
      stage: "evaluator",
      durationMs: Date.now() - startedAt,
      success: false,
      errorCode: body.error.code,
    });
    return NextResponse.json(body, { status });
  }
}
