import { loadEnvConfig } from "@next/env";
import path from "node:path";

import type { CandidateEvaluation } from "@/lib/schemas";
import { evaluateControlledPermutation } from "@/lib/server/order-stability";
import {
  OrderStabilityCheckpointSchema,
  OrderStabilityPlanSchema,
  OrderStabilitySchema,
  StudyManifestSchema,
} from "@/lib/study/schemas";
import { readJson, studyDataDirectory, writeJson } from "@/scripts/study-io";

loadEnvConfig(process.cwd());

function rankMap(evaluations: CandidateEvaluation[]) {
  return new Map(evaluations.map((evaluation) => [evaluation.candidateId, evaluation]));
}

function compareSet(first: CandidateEvaluation[], second: CandidateEvaluation[]) {
  const firstById = rankMap(first);
  const secondById = rankMap(second);
  const candidateIds = [...firstById.keys()].sort();
  const firstTop = first.find(({ finalRank }) => finalRank === 1)?.candidateId;
  const secondTop = second.find(({ finalRank }) => finalRank === 1)?.candidateId;
  let pairwiseAgreements = 0;
  for (let left = 0; left < candidateIds.length; left += 1) {
    for (let right = left + 1; right < candidateIds.length; right += 1) {
      const leftId = candidateIds[left];
      const rightId = candidateIds[right];
      const firstOrder = Math.sign(
        (firstById.get(leftId)?.finalRank ?? 4) -
          (firstById.get(rightId)?.finalRank ?? 4),
      );
      const secondOrder = Math.sign(
        (secondById.get(leftId)?.finalRank ?? 4) -
          (secondById.get(rightId)?.finalRank ?? 4),
      );
      if (firstOrder === secondOrder) pairwiseAgreements += 1;
    }
  }
  const scoreMovements = candidateIds.map((candidateId) =>
    Math.abs(
      (firstById.get(candidateId)?.overallScore ?? 0) -
        (secondById.get(candidateId)?.overallScore ?? 0),
    ),
  );
  const confidenceLabelChanges = candidateIds.filter(
    (candidateId) =>
      firstById.get(candidateId)?.confidence !==
      secondById.get(candidateId)?.confidence,
  ).length;
  return {
    topChoiceMatch: firstTop !== undefined && firstTop === secondTop,
    pairwiseAgreements,
    pairwiseComparisons: 3 as const,
    maximumScoreMovement: Math.max(...scoreMovements),
    confidenceLabelChanges,
  };
}

async function main() {
  const [manifest, plan, checkpointInput] = await Promise.all([
    readJson(path.join(studyDataDirectory, "study-manifest.json")).then((value) =>
      StudyManifestSchema.parse(value),
    ),
    readJson(path.join(studyDataDirectory, "order-stability-plan.json")).then((value) =>
      OrderStabilityPlanSchema.parse(value),
    ),
    readJson(path.join(studyDataDirectory, "order-stability-checkpoint.json")).then((value) =>
      OrderStabilityCheckpointSchema.parse(value),
    ),
  ]);
  if (manifest.status !== "approved") {
    throw new Error("Order stability is blocked until the owner approves and freezes the study manifest.");
  }
  if (plan.sets.length < 4) {
    throw new Error("Order stability requires at least four predeclared candidate sets.");
  }
  if (
    plan.studyVersion !== manifest.studyVersion ||
    checkpointInput.studyVersion !== manifest.studyVersion
  ) {
    throw new Error("Stability plan/checkpoint version does not match the approved study.");
  }

  let checkpoint = checkpointInput;
  for (const [index, set] of plan.sets.entries()) {
    let run = checkpoint.runs.find(({ setId }) => setId === set.setId) ?? {
      setId: set.setId,
    };
    if (!run.first) {
      process.stdout.write(`Evaluating ${set.setId} permutation 1 (${index + 1}/${plan.sets.length})…\n`);
      run = {
        ...run,
        first: await evaluateControlledPermutation({
          premise: set.premise,
          audience: set.audience,
          candidates: set.candidates,
          permutation: set.permutations[0],
        }),
      };
      checkpoint = {
        ...checkpoint,
        runs: [...checkpoint.runs.filter(({ setId }) => setId !== set.setId), run],
      };
      await writeJson(
        path.join(studyDataDirectory, "order-stability-checkpoint.json"),
        OrderStabilityCheckpointSchema.parse(checkpoint),
      );
    }
    if (!run.second) {
      process.stdout.write(`Evaluating ${set.setId} permutation 2 (${index + 1}/${plan.sets.length})…\n`);
      run = {
        ...run,
        second: await evaluateControlledPermutation({
          premise: set.premise,
          audience: set.audience,
          candidates: set.candidates,
          permutation: set.permutations[1],
        }),
      };
      checkpoint = {
        ...checkpoint,
        runs: [...checkpoint.runs.filter(({ setId }) => setId !== set.setId), run],
      };
      await writeJson(
        path.join(studyDataDirectory, "order-stability-checkpoint.json"),
        OrderStabilityCheckpointSchema.parse(checkpoint),
      );
    }
  }

  const setResults = plan.sets.map((set) => {
    const run = checkpoint.runs.find(({ setId }) => setId === set.setId);
    if (!run?.first || !run.second) {
      throw new Error(`Planned set ${set.setId} is incomplete.`);
    }
    return { setId: set.setId, ...compareSet(run.first, run.second) };
  });
  const topChoiceMatches = setResults.filter(({ topChoiceMatch }) => topChoiceMatch).length;
  const pairwiseAgreements = setResults.reduce(
    (sum, result) => sum + result.pairwiseAgreements,
    0,
  );
  const orderStability = OrderStabilitySchema.parse({
    schemaVersion: 1,
    studyVersion: manifest.studyVersion,
    generatedAt: new Date().toISOString(),
    status: "complete",
    plannedSets: plan.sets.length,
    completedSets: setResults.length,
    evaluatedSets: setResults.length,
    topChoiceMatches,
    topChoiceAgreementRate: topChoiceMatches / setResults.length,
    pairwiseOrderAgreementRate: pairwiseAgreements / (setResults.length * 3),
    unstableTopChoices: setResults.length - topChoiceMatches,
    sets: setResults,
    notes: [
      "Every predeclared set used two permutations, fresh opaque IDs, unchanged candidate text, and production scoring.",
      "Checkpointed valid calls are reused so reruns execute only missing permutations after a provider failure.",
    ],
  });
  await writeJson(path.join(studyDataDirectory, "order-stability.json"), orderStability);
  process.stdout.write(
    `Completed ${setResults.length} sets: ${topChoiceMatches}/${setResults.length} matching top choices and ${pairwiseAgreements}/${setResults.length * 3} matching pairwise orders.\n`,
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : "Order-stability analysis failed."}\n`);
  process.exitCode = 1;
});
