import type {
  AudienceProfile,
  CandidateEvaluation,
  JokeCandidate,
  RewriteOperation,
} from "@/lib/schemas";
import { PIPELINE_SETTINGS } from "@/lib/pipeline-config";
import { validateRewriteEffect } from "@/lib/rewrite-validation";
import { RewriteResultSchema } from "@/lib/schemas";
import { generateJsonText } from "@/lib/server/gemma";
import {
  buildRewriterPrompt,
  REWRITER_SYSTEM_INSTRUCTION,
} from "@/lib/server/prompts";
import { generateValidatedJson } from "@/lib/server/validated-generation";

export async function rewriteCandidate(input: {
  premise: string;
  audience: AudienceProfile;
  candidate: JokeCandidate;
  evaluation: CandidateEvaluation;
  operation: RewriteOperation;
  preserveLines: string[];
  maxWords: number;
}) {
  const result = await generateValidatedJson({
    generate: (prompt) =>
      generateJsonText({
        systemInstruction: REWRITER_SYSTEM_INSTRUCTION,
        prompt,
        temperature: PIPELINE_SETTINGS.rewriter.temperature,
        maxOutputTokens: PIPELINE_SETTINGS.rewriter.maxOutputTokens,
      }),
    prompt: buildRewriterPrompt({
      premise: input.premise,
      audience: input.audience,
      candidate: {
        mechanism: input.candidate.mechanism,
        setup: input.candidate.setup,
        punchline: input.candidate.punchline,
        jokeText: input.candidate.jokeText,
      },
      operation: input.operation,
      revisionAdvice: input.evaluation.revisionAdvice,
      whyItMayFail: input.evaluation.whyItMayFail,
      preserveLines: input.preserveLines,
      maxWords: input.maxWords,
    }),
    schema: RewriteResultSchema,
    validate: (result) => {
      const issues = validateRewriteEffect({
        originalText: input.candidate.jokeText,
        operation: input.operation,
        result,
      });
      if (result.rewrittenText.trim().split(/\s+/).length > input.maxWords) {
        issues.push(`The rewrite exceeded ${input.maxWords} words.`);
      }
      for (const line of input.preserveLines) {
        if (
          !result.rewrittenText
            .toLocaleLowerCase()
            .includes(line.toLocaleLowerCase())
        ) {
          issues.push(`The required line was not preserved: ${line}`);
        }
      }
      if (
        input.preserveLines.length > 0 &&
        result.preservedElements.length === 0
      ) {
        issues.push("The response did not identify preserved elements.");
      }
      return issues;
    },
  });

  return RewriteResultSchema.parse(result);
}
