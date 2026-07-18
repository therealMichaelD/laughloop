import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  MIN_PRIMARY_TRIALS,
  MIN_PREDICTOR_TRIALS,
} from "@/lib/study/config";
import { buildPublicStudyArtifacts, publicPacketContainsSourceLabels } from "@/lib/study/public-packet";
import {
  AggregateStudyResultsSchema,
  OrderStabilityPlanSchema,
  OrderStabilitySchema,
  PublicStudyPacketSchema,
  StudyKeySchema,
  StudyManifestSchema,
} from "@/lib/study/schemas";
import {
  readJson,
  readStudyBlindingSecret,
  studyDataDirectory,
} from "@/scripts/study-io";

function canonical(value: unknown) {
  return JSON.stringify(value);
}

async function main() {
  const [
    manifestRaw,
    publicRaw,
    keyRaw,
    orderRaw,
    planRaw,
    aggregateRaw,
    rawIgnore,
    blindingSecret,
  ] =
    await Promise.all([
      readJson(path.join(studyDataDirectory, "study-manifest.json")),
      readJson(path.join(studyDataDirectory, "public-packet.json")),
      readJson(path.join(studyDataDirectory, "study-key.json")),
      readJson(path.join(studyDataDirectory, "order-stability.json")),
      readJson(path.join(studyDataDirectory, "order-stability-plan.json")),
      readJson(path.join(studyDataDirectory, "aggregate-results.json")),
      readFile(path.join(studyDataDirectory, "raw", ".gitignore"), "utf8"),
      readStudyBlindingSecret(),
    ]);
  const manifest = StudyManifestSchema.parse(manifestRaw);
  const publicPacket = PublicStudyPacketSchema.parse(publicRaw);
  const studyKey = StudyKeySchema.parse(keyRaw);
  const orderStability = OrderStabilitySchema.parse(orderRaw);
  const plan = OrderStabilityPlanSchema.parse(planRaw);
  const aggregate = AggregateStudyResultsSchema.parse(aggregateRaw);
  if (!rawIgnore.includes("*")) throw new Error("Raw response exports are not Git-ignored.");
  if (
    [publicPacket.studyVersion, studyKey.studyVersion, orderStability.studyVersion, plan.studyVersion, aggregate.studyVersion].some(
      (version) => version !== manifest.studyVersion,
    )
  ) {
    throw new Error("Day 3 study artifacts do not share one study version.");
  }

  const rebuilt = buildPublicStudyArtifacts(manifest, blindingSecret);
  if (canonical(rebuilt.publicPacket) !== canonical(publicPacket)) {
    throw new Error("Public packet is stale relative to the reviewed manifest.");
  }
  if (canonical(rebuilt.studyKey) !== canonical(studyKey)) {
    throw new Error("Private study key is stale relative to the reviewed manifest.");
  }
  if (publicPacketContainsSourceLabels(publicPacket)) {
    throw new Error("The participant packet contains a source-bearing label.");
  }

  const primary = manifest.trials.filter(({ comparisonKind }) => comparisonKind === "baseline");
  const predictor = manifest.trials.filter(
    ({ comparisonKind }) => comparisonKind === "predictor_validation",
  );
  const audiences = new Set(primary.map(({ audienceId }) => audienceId));
  const premises = new Set(primary.map(({ premiseId }) => premiseId));
  const pending: string[] = [];
  if (primary.length < MIN_PRIMARY_TRIALS) pending.push(`${MIN_PRIMARY_TRIALS - primary.length} more primary drafts`);
  if (predictor.length < MIN_PREDICTOR_TRIALS) pending.push(`${MIN_PREDICTOR_TRIALS - predictor.length} more predictor drafts`);
  if (premises.size < 10) pending.push(`${10 - premises.size} more unique primary premises`);
  if (audiences.size < 3) pending.push(`${3 - audiences.size} more primary audiences`);
  if (plan.sets.length > 0 && plan.sets.length < 4) pending.push("a four-set stability plan");

  process.stdout.write(
    [
      `Study ${manifest.studyVersion} is schema-valid.`,
      `${primary.length} primary trials, ${predictor.length} predictor trials, ${premises.size} primary premises, ${audiences.size} audiences.`,
      `${publicPacket.trials.length} participant-visible approved trials; ${plan.sets.length} frozen stability sets.`,
      pending.length ? `Pending: ${pending.join(", ")}.` : "All pre-collection structural targets are present.",
    ].join("\n") + "\n",
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : "Study validation failed."}\n`);
  process.exitCode = 1;
});
