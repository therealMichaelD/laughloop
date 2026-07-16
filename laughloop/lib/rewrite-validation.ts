import type { RewriteOperation, RewriteResult } from "@/lib/schemas";

function normalizedJoke(value: string) {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function wordCount(value: string) {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

export function validateRewriteEffect(input: {
  originalText: string;
  operation: RewriteOperation;
  result: RewriteResult;
}) {
  const issues: string[] = [];
  const originalWords = wordCount(input.originalText);
  const rewrittenWords = wordCount(input.result.rewrittenText);

  if (
    normalizedJoke(input.originalText) ===
    normalizedJoke(input.result.rewrittenText)
  ) {
    issues.push(
      "The rewrite must make a substantive change, not only capitalization, punctuation, or spacing.",
    );
  }
  if (input.operation === "shorten_setup" && rewrittenWords >= originalWords) {
    issues.push("Shorten setup must reduce the joke's word count.");
  }
  if (input.operation === "add_tag" && rewrittenWords <= originalWords) {
    issues.push("Add tag must add a new spoken beat to the joke.");
  }

  return issues;
}
