import { loadEnvConfig } from "@next/env";
import path from "node:path";

import { PROMPT_VERSIONS } from "@/lib/pipeline-config";
import { textSimilarity } from "@/lib/schemas";
import { generateGenericBaseline } from "@/lib/server/baseline";
import { evaluateCandidates } from "@/lib/server/evaluator";
import { getGemmaModel } from "@/lib/server/gemma";
import { writeCandidates } from "@/lib/server/writer";
import { STUDY_PROMPT_VERSIONS } from "@/lib/study/config";
import { buildPublicStudyArtifacts } from "@/lib/study/public-packet";
import { buildStimulusReviewDocument } from "@/lib/study/review-document";
import {
  StudyManifestSchema,
  type StudyManifestTrial,
  type StudySourceCandidate,
} from "@/lib/study/schemas";
import {
  readJson,
  readOrCreateStudyBlindingSecret,
  studyDataDirectory,
  writeJson,
  writeText,
} from "@/scripts/study-io";

loadEnvConfig(process.cwd());

const SAFE_PREMISE_OVERRIDES: Record<string, string> = {
  "trial-07":
    "Password rules ask for a symbol, a number, and a minor administrative miracle.",
};

function targetTrialIds() {
  const ids = process.argv
    .slice(2)
    .filter((argument) => argument.startsWith("--trial="))
    .map((argument) => argument.slice("--trial=".length));

  if (ids.length === 0) {
    throw new Error(
      "Pass at least one draft trial ID, for example --trial=trial-07.",
    );
  }
  if (new Set(ids).size !== ids.length) {
    throw new Error("Each target trial ID must be provided only once.");
  }
  return ids;
}

function sourceCandidate(input: {
  candidateId: string;
  jokeText: string;
  source: StudySourceCandidate["source"];
  promptVersion: string;
  mechanism?: StudySourceCandidate["mechanism"];
  predictedRank?: StudySourceCandidate["predictedRank"];
  estimatedFit?: number;
  disagreement?: number;
  risk?: StudySourceCandidate["risk"];
}): StudySourceCandidate {
  return {
    candidateId: input.candidateId,
    source: input.source,
    jokeText: input.jokeText,
    model: getGemmaModel(),
    promptVersion: input.promptVersion,
    mechanism: input.mechanism,
    predictedRank: input.predictedRank,
    estimatedFit: input.estimatedFit,
    disagreement: input.disagreement,
    risk: input.risk,
  };
}

async function regenerateTrial(
  trial: StudyManifestTrial,
): Promise<StudyManifestTrial> {
  const premise = SAFE_PREMISE_OVERRIDES[trial.trialId] ?? trial.premise;
  const candidates = await writeCandidates(premise, trial.audienceSnapshot);
  const evaluations = await evaluateCandidates(
    premise,
    trial.audienceSnapshot,
    candidates,
  );
  const ranked = [...evaluations].sort(
    (left, right) => left.finalRank - right.finalRank,
  );
  const winnerEvaluation = ranked[0];
  const winner = candidates.find(
    ({ id }) => id === winnerEvaluation.candidateId,
  );
  if (!winner) {
    throw new Error(`Could not map the winner for ${trial.trialId}.`);
  }

  if (trial.comparisonKind === "predictor_validation") {
    const lowerEvaluation = ranked[2];
    const lowerCandidate = candidates.find(
      ({ id }) => id === lowerEvaluation.candidateId,
    );
    if (!lowerCandidate) {
      throw new Error(
        `Could not map the lower-ranked candidate for ${trial.trialId}.`,
      );
    }
    return {
      ...trial,
      premise,
      candidateA: sourceCandidate({
        candidateId: trial.candidateA.candidateId,
        source: "laughloop",
        jokeText: winner.jokeText,
        promptVersion: PROMPT_VERSIONS.writer,
        mechanism: winner.mechanism,
        predictedRank: 1,
        estimatedFit: winnerEvaluation.overallScore,
        disagreement: winnerEvaluation.disagreement,
        risk: winnerEvaluation.aggregatedRisk,
      }),
      candidateB: sourceCandidate({
        candidateId: trial.candidateB.candidateId,
        source: "laughloop",
        jokeText: lowerCandidate.jokeText,
        promptVersion: PROMPT_VERSIONS.writer,
        mechanism: lowerCandidate.mechanism,
        predictedRank: 3,
        estimatedFit: lowerEvaluation.overallScore,
        disagreement: lowerEvaluation.disagreement,
        risk: lowerEvaluation.aggregatedRisk,
      }),
      reviewStatus: "draft",
      reviewNotes:
        "Regenerated after owner rejected the previous automatically flagged candidate.",
    };
  }

  let baseline = await generateGenericBaseline(premise);
  if (textSimilarity(winner.jokeText, baseline.jokeText) >= 0.72) {
    baseline = await generateGenericBaseline(premise);
  }
  if (textSimilarity(winner.jokeText, baseline.jokeText) >= 0.72) {
    throw new Error(
      `Baseline remained too similar for ${trial.trialId}; the draft was not replaced.`,
    );
  }

  return {
    ...trial,
    premise,
    candidateA: sourceCandidate({
      candidateId: trial.candidateA.candidateId,
      source: "laughloop",
      jokeText: winner.jokeText,
      promptVersion: PROMPT_VERSIONS.writer,
      mechanism: winner.mechanism,
      predictedRank: 1,
      estimatedFit: winnerEvaluation.overallScore,
      disagreement: winnerEvaluation.disagreement,
      risk: winnerEvaluation.aggregatedRisk,
    }),
    candidateB: sourceCandidate({
      candidateId: trial.candidateB.candidateId,
      source: "generic_baseline",
      jokeText: baseline.jokeText,
      promptVersion: STUDY_PROMPT_VERSIONS.genericBaseline,
    }),
    reviewStatus: "draft",
    reviewNotes:
      "Regenerated after owner rejected the previous automatically flagged candidate.",
  };
}

async function main() {
  const ids = targetTrialIds();
  const manifestPath = path.join(studyDataDirectory, "study-manifest.json");
  const existing = StudyManifestSchema.parse(await readJson(manifestPath));
  if (existing.status !== "draft") {
    throw new Error("Only a draft study manifest may receive replacements.");
  }

  const targets = new Map(
    existing.trials
      .filter((trial) => ids.includes(trial.trialId))
      .map((trial) => [trial.trialId, trial]),
  );
  for (const id of ids) {
    const trial = targets.get(id);
    if (!trial) throw new Error(`Unknown target trial: ${id}.`);
    if (trial.reviewStatus !== "draft") {
      throw new Error(`Refusing to replace reviewed trial ${id}.`);
    }
  }

  const replacements = new Map<string, StudyManifestTrial>();
  for (const id of ids) {
    process.stdout.write(`Regenerating ${id} through the live pipeline…\n`);
    replacements.set(id, await regenerateTrial(targets.get(id)!));
  }

  const manifest = StudyManifestSchema.parse({
    ...existing,
    trials: existing.trials.map(
      (trial) => replacements.get(trial.trialId) ?? trial,
    ),
  });
  const blindingSecret = await readOrCreateStudyBlindingSecret();
  const { publicPacket, studyKey } = buildPublicStudyArtifacts(
    manifest,
    blindingSecret,
  );

  await Promise.all([
    writeJson(manifestPath, manifest),
    writeJson(
      path.join(studyDataDirectory, "public-packet.json"),
      publicPacket,
    ),
    writeJson(path.join(studyDataDirectory, "study-key.json"), studyKey),
    writeText(
      path.join(process.cwd(), "docs", "STUDY_STIMULUS_REVIEW.md"),
      buildStimulusReviewDocument(manifest),
    ),
  ]);
  process.stdout.write(
    `Replaced ${ids.join(", ")}. All replacements remain drafts pending owner review.\n`,
  );
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : "Study replacement failed."}\n`,
  );
  process.exitCode = 1;
});
