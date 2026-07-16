import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import { NYC_TECH_MEETUP_AUDIENCE } from "@/lib/audience";
import {
  GenerateRequestSchema,
  GenerateResponseSchema,
} from "@/lib/schemas";
import { invalidRequest, toErrorResponse } from "@/lib/server/errors";
import { getGemmaModel } from "@/lib/server/gemma";
import { logDevelopmentRequest } from "@/lib/server/observability";
import { writeCandidates } from "@/lib/server/writer";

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

    const input = GenerateRequestSchema.parse(body);
    const candidates = await writeCandidates(
      input.premise,
      NYC_TECH_MEETUP_AUDIENCE,
    );
    const durationMs = Date.now() - startedAt;
    const response = GenerateResponseSchema.parse({
      requestId,
      model: getGemmaModel(),
      durationMs,
      candidates,
    });

    logDevelopmentRequest({
      requestId,
      stage: "writer",
      durationMs,
      success: true,
      errorCode: "OK",
    });

    return NextResponse.json(response);
  } catch (error) {
    const { status, body } = toErrorResponse(error);
    logDevelopmentRequest({
      requestId,
      stage: "writer",
      durationMs: Date.now() - startedAt,
      success: false,
      errorCode: body.error.code,
    });
    return NextResponse.json(body, { status });
  }
}
