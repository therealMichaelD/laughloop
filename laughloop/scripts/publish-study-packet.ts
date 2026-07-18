import path from "node:path";

import {
  MIN_PRIMARY_TRIALS,
  MIN_PREDICTOR_TRIALS,
} from "@/lib/study/config";
import { buildPublicStudyArtifacts, publicPacketContainsSourceLabels } from "@/lib/study/public-packet";
import { StudyManifestSchema } from "@/lib/study/schemas";
import {
  readJson,
  readOrCreateStudyBlindingSecret,
  studyDataDirectory,
  writeJson,
} from "@/scripts/study-io";

async function main() {
  const manifest = StudyManifestSchema.parse(
    await readJson(path.join(studyDataDirectory, "study-manifest.json")),
  );
  const primary = manifest.trials.filter(({ comparisonKind }) => comparisonKind === "baseline");
  const predictor = manifest.trials.filter(
    ({ comparisonKind }) => comparisonKind === "predictor_validation",
  );
  if (manifest.status !== "approved") {
    throw new Error("The owner must explicitly set the reviewed manifest status to approved before publication.");
  }
  if (manifest.trials.some(({ reviewStatus }) => reviewStatus !== "approved")) {
    throw new Error("Every trial must have explicit human approval before publication.");
  }
  if (primary.length < MIN_PRIMARY_TRIALS || predictor.length < MIN_PREDICTOR_TRIALS) {
    throw new Error("The reviewed study does not meet the required primary/predictor trial counts.");
  }
  if (new Set(primary.map(({ premiseId }) => premiseId)).size < 10) {
    throw new Error("The approved primary study requires at least ten premises.");
  }
  const blindingSecret = await readOrCreateStudyBlindingSecret();
  const { publicPacket, studyKey } = buildPublicStudyArtifacts(
    manifest,
    blindingSecret,
  );
  if (publicPacketContainsSourceLabels(publicPacket)) {
    throw new Error("Source-bearing content leaked into the public study packet.");
  }
  await Promise.all([
    writeJson(path.join(studyDataDirectory, "public-packet.json"), publicPacket),
    writeJson(path.join(studyDataDirectory, "study-key.json"), studyKey),
  ]);
  process.stdout.write(`Published ${publicPacket.trials.length} source-free approved trials for ${manifest.studyVersion}.\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : "Study publication failed."}\n`);
  process.exitCode = 1;
});
