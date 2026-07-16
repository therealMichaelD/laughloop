import type { ZodType } from "zod";

import { ModelOutputError } from "@/lib/server/errors";

type ValidatedGenerationOptions<T> = {
  generate: (prompt: string) => Promise<string>;
  prompt: string;
  schema: ZodType<T>;
  validate?: (value: T) => string[];
};

type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; issue: string };

function unwrapJsonFence(value: string) {
  const trimmed = value.trim();
  const match = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return match?.[1]?.trim() ?? trimmed;
}

export function parseValidatedJson<T>(
  raw: string,
  schema: ZodType<T>,
  validate?: (value: T) => string[],
): ParseResult<T> {
  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(unwrapJsonFence(raw));
  } catch {
    return { success: false, issue: "Response was not valid JSON." };
  }

  const parsed = schema.safeParse(parsedJson);
  if (!parsed.success) {
    const issue = parsed.error.issues
      .slice(0, 6)
      .map(({ path, message }) => `${path.join(".") || "root"}: ${message}`)
      .join("; ");
    return { success: false, issue };
  }

  const businessIssues = validate?.(parsed.data) ?? [];
  if (businessIssues.length > 0) {
    return { success: false, issue: businessIssues.slice(0, 6).join("; ") };
  }

  return { success: true, data: parsed.data };
}

function buildRepairPrompt(raw: string, issue: string) {
  return `The previous response did not satisfy the required JSON contract.

Validation problems:
${issue}

Previous response:
${raw.slice(0, 12_000)}

Repair the response. Return the complete corrected JSON object only. Do not add markdown, commentary, or new keys.`;
}

export async function generateValidatedJson<T>({
  generate,
  prompt,
  schema,
  validate,
}: ValidatedGenerationOptions<T>) {
  const firstRaw = await generate(prompt);
  const first = parseValidatedJson(firstRaw, schema, validate);
  if (first.success) return first.data;

  const repairedRaw = await generate(buildRepairPrompt(firstRaw, first.issue));
  const repaired = parseValidatedJson(repairedRaw, schema, validate);
  if (repaired.success) return repaired.data;

  throw new ModelOutputError({
    cause: new Error(`Repair validation failed: ${repaired.issue}`),
  });
}
