import type {
  CandidateEvaluation,
  RewriteOperation,
} from "@/lib/schemas";

export type FitLabel =
  | "Strong fit"
  | "Promising fit"
  | "Mixed fit"
  | "Limited fit";

export function estimatedFitLabel(fitMedian: number): FitLabel {
  if (fitMedian >= 4.5) return "Strong fit";
  if (fitMedian >= 3.5) return "Promising fit";
  if (fitMedian >= 2.5) return "Mixed fit";
  return "Limited fit";
}

export function panelAgreementLabel(
  disagreement: CandidateEvaluation["disagreementLabel"],
) {
  if (disagreement === "low") return "Strong panel agreement";
  if (disagreement === "medium") return "Mixed panel agreement";
  return "Low panel agreement";
}

export function reviewedReplayOperation(
  evaluation: CandidateEvaluation,
): RewriteOperation | undefined {
  const advice = evaluation.revisionAdvice.toLocaleLowerCase();

  if (/\b(tag|button)\b/.test(advice)) return "add_tag";
  if (/\b(trim|shorten|tighten|cut|compress)\b/.test(advice)) {
    return "shorten_setup";
  }
  if (/\b(specific|concrete|detail|name|example|metric)\b/.test(advice)) {
    return "add_specificity";
  }
  if (/\b(rhythm|spoken|aloud|beat)\b/.test(advice)) {
    return "improve_spoken_rhythm";
  }
  if (/\b(safer|gentler|cleaner)\b/.test(advice)) return "make_safer";
  if (/\b(bolder|sharper|riskier)\b/.test(advice)) return "make_bolder";
  if (/\b(point of view|perspective)\b/.test(advice)) {
    return "shift_point_of_view";
  }
  if (/\b(wording|voice)\b/.test(advice)) return "preserve_wording";
  if (/\b(surprise|reveal|turn)\b/.test(advice)) return "increase_surprise";
  return undefined;
}

export type DiffPart = {
  value: string;
  kind: "same" | "added" | "removed";
};

const TOKEN_PATTERN = /\s+|[\p{L}\p{N}’'-]+|[^\s\p{L}\p{N}]/gu;
const WORD_PATTERN = /[\p{L}\p{N}’'-]+/gu;

function tokens(text: string) {
  return text.match(TOKEN_PATTERN) ?? [];
}

function comparableToken(token: string) {
  return token.trim().toLocaleLowerCase();
}

export function diffWords(original: string, revised: string) {
  const left = tokens(original);
  const right = tokens(revised);
  const rows = left.length + 1;
  const columns = right.length + 1;
  const table = Array.from({ length: rows }, () =>
    Array<number>(columns).fill(0),
  );

  for (let leftIndex = left.length - 1; leftIndex >= 0; leftIndex -= 1) {
    for (let rightIndex = right.length - 1; rightIndex >= 0; rightIndex -= 1) {
      table[leftIndex][rightIndex] =
        comparableToken(left[leftIndex]) === comparableToken(right[rightIndex])
          ? table[leftIndex + 1][rightIndex + 1] + 1
          : Math.max(
              table[leftIndex + 1][rightIndex],
              table[leftIndex][rightIndex + 1],
            );
    }
  }

  const originalParts: DiffPart[] = [];
  const revisedParts: DiffPart[] = [];
  let leftIndex = 0;
  let rightIndex = 0;

  while (leftIndex < left.length && rightIndex < right.length) {
    if (
      comparableToken(left[leftIndex]) === comparableToken(right[rightIndex])
    ) {
      originalParts.push({ value: left[leftIndex], kind: "same" });
      revisedParts.push({ value: right[rightIndex], kind: "same" });
      leftIndex += 1;
      rightIndex += 1;
    } else if (
      table[leftIndex + 1][rightIndex] >=
      table[leftIndex][rightIndex + 1]
    ) {
      originalParts.push({ value: left[leftIndex], kind: "removed" });
      leftIndex += 1;
    } else {
      revisedParts.push({ value: right[rightIndex], kind: "added" });
      rightIndex += 1;
    }
  }

  while (leftIndex < left.length) {
    originalParts.push({ value: left[leftIndex], kind: "removed" });
    leftIndex += 1;
  }
  while (rightIndex < right.length) {
    revisedParts.push({ value: right[rightIndex], kind: "added" });
    rightIndex += 1;
  }

  return { originalParts, revisedParts };
}

export function wordCount(text: string) {
  return text.match(WORD_PATTERN)?.length ?? 0;
}

export function estimatedSpeakingSeconds(text: string) {
  return Math.max(1, Math.round(wordCount(text) / 2.5));
}

export function signedDelta(value: number) {
  if (value === 0) return "no change";
  return `${value > 0 ? "+" : "−"}${Math.abs(value)}`;
}

export type FeedbackVariantChoice = {
  variant: "original" | "rewritten";
  rewriteText: string | undefined;
};

export function feedbackVariantForRewrite(
  choice: FeedbackVariantChoice,
  nextRewrite: string | undefined,
) {
  if (!nextRewrite) return "original" as const;
  if (choice.rewriteText !== nextRewrite) return "rewritten" as const;
  return choice.variant;
}
