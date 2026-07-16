import { randomUUID } from "node:crypto";

import type { AudienceProfile, JokeCandidate } from "@/lib/schemas";
import { PIPELINE_SETTINGS } from "@/lib/pipeline-config";
import {
  JokeCandidateSchema,
  WriterOutputSchema,
} from "@/lib/schemas";
import { generateJsonText } from "@/lib/server/gemma";
import {
  buildWriterPrompt,
  WRITER_SYSTEM_INSTRUCTION,
} from "@/lib/server/prompts";
import { generateValidatedJson } from "@/lib/server/validated-generation";

export async function writeCandidates(
  premise: string,
  audience: AudienceProfile,
) {
  const output = await generateValidatedJson({
    generate: (prompt) =>
      generateJsonText({
        systemInstruction: WRITER_SYSTEM_INSTRUCTION,
        prompt,
        temperature: PIPELINE_SETTINGS.writer.temperature,
        maxOutputTokens: PIPELINE_SETTINGS.writer.maxOutputTokens,
      }),
    prompt: buildWriterPrompt(premise, audience),
    schema: WriterOutputSchema,
    validate: ({ candidates }) =>
      candidates.some(({ mechanism }) => mechanism === "callback")
        ? ["Callback is unavailable because no earlier-set context was supplied."]
        : [],
  });

  return output.candidates.map((candidate) =>
    JokeCandidateSchema.parse({
      ...candidate,
      id: `joke-${randomUUID()}`,
    }),
  ) satisfies JokeCandidate[];
}
