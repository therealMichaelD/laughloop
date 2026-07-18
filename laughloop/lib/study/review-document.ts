import { textSimilarity } from "@/lib/schemas";
import type { StudyManifest, StudySourceCandidate } from "@/lib/study/schemas";

function wordCount(value: string) {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

function contentFlags(candidate: StudySourceCandidate) {
  const flags: string[] = [];
  if (/as an ai|language model|cannot comply|input_data/i.test(candidate.jokeText)) {
    flags.push("model/meta text");
  }
  if (/\b(blood|hostage|suicide|kill|weapon|violent|sacrifice)\b/i.test(candidate.jokeText)) {
    flags.push("violence or coercion metaphor");
  }
  if (/\b(Obama|Biden|Trump|prime minister|president)\b/i.test(candidate.jokeText)) {
    flags.push("political figure/reference");
  }
  if (/\bSarah\b/.test(candidate.jokeText)) {
    flags.push("named-person reference");
  }
  if (/laughloop|generic baseline/i.test(candidate.jokeText)) {
    flags.push("possible source cue");
  }
  if (wordCount(candidate.jokeText) > 55) flags.push("over 55 spoken words");
  return flags;
}

export function buildStimulusReviewDocument(manifest: StudyManifest) {
  const fullyApproved =
    manifest.status === "approved" &&
    manifest.trials.every(({ reviewStatus }) => reviewStatus === "approved");
  const sections = manifest.trials.map((trial) => {
    const candidates = [trial.candidateA, trial.candidateB];
    const duplicateScore = textSimilarity(candidates[0].jokeText, candidates[1].jokeText);
    const flags = candidates.flatMap((candidate, index) =>
      contentFlags(candidate).map(
        (flag) => `candidate ${index === 0 ? "A" : "B"}: ${flag}`,
      ),
    );
    return `## ${trial.trialId} — ${trial.comparisonKind}

- Premise: ${trial.premise}
- Audience: ${trial.audienceSnapshot.name}
- Review status: **${trial.reviewStatus}**
- Near-duplicate score: ${duplicateScore.toFixed(3)}
- Automatic flags: ${flags.length ? flags.join(", ") : trial.reviewStatus === "approved" ? "none" : "none (human review still required)"}

| Source | Candidate | Words | Rank | Estimated fit | Mechanism |
|---|---|---:|---:|---:|---|
${candidates
  .map(
    (candidate) =>
      `| ${candidate.source} | ${candidate.jokeText.replace(/\|/g, "\\|")} | ${wordCount(candidate.jokeText)} | ${candidate.predictedRank ?? "—"} | ${candidate.estimatedFit ?? "—"} | ${candidate.mechanism ?? "—"} |`,
  )
  .join("\n")}

Owner review checklist:

- [${trial.reviewStatus === "approved" ? "x" : " "}] Both candidates are coherent and speakable.
- [${trial.reviewStatus === "approved" ? "x" : " "}] The baseline is fair and not intentionally weakened.
- [${trial.reviewStatus === "approved" ? "x" : " "}] The LaughLoop candidate is the deterministic panel selection where required.
- [${trial.reviewStatus === "approved" ? "x" : " "}] No source cue, unsafe content, broken formatting, or accidental near duplicate appears.
- [${trial.reviewStatus === "approved" ? "x" : " "}] Approve or reject this trial explicitly.
`;
  });

  return `# Study Stimulus Review

> Study: \`${manifest.studyVersion}\`
> Status: **${fullyApproved ? "APPROVED — FROZEN FOR PARTICIPANT TESTING" : `${manifest.status.toUpperCase()} — HUMAN APPROVAL REQUIRED UNTIL EVERY TRIAL IS REVIEWED`}**
> Generated with: \`${manifest.model}\`

${fullyApproved ? "Owner approval is recorded in the canonical manifest. This source-labeled document remains private; participants receive only the blinded public packet." : "Do not start collection from this document. Review every pair, record explicit approval or rejection, then update the canonical manifest and run `npm run study:publish`. Passing schemas and automated flags do not approve humor content."}

${sections.join("\n---\n\n")}`;
}
