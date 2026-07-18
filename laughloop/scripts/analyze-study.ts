import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { analyzeStudyResponses, importStudyResponses } from "@/lib/study/analysis";
import { buildDay3ResultsDocument } from "@/lib/study/results-document";
import {
  OrderStabilitySchema,
  StudyKeySchema,
  StudyManifestSchema,
} from "@/lib/study/schemas";
import {
  rawDataDirectory,
  readJson,
  studyDataDirectory,
  writeJson,
  writeText,
} from "@/scripts/study-io";

async function main() {
  const [manifest, studyKey, orderStability] = await Promise.all([
    readJson(path.join(studyDataDirectory, "study-manifest.json")).then((value) =>
      StudyManifestSchema.parse(value),
    ),
    readJson(path.join(studyDataDirectory, "study-key.json")).then((value) =>
      StudyKeySchema.parse(value),
    ),
    readJson(path.join(studyDataDirectory, "order-stability.json")).then((value) =>
      OrderStabilitySchema.parse(value),
    ),
  ]);
  const filenames = (await readdir(rawDataDirectory))
    .filter((filename) => filename.endsWith(".json"))
    .sort();
  const files = await Promise.all(
    filenames.map(async (filename) => {
      try {
        return {
          filename,
          data: JSON.parse(await readFile(path.join(rawDataDirectory, filename), "utf8")) as unknown,
        };
      } catch {
        return { filename, data: null };
      }
    }),
  );
  const imported = importStudyResponses({
    files,
    studyVersion: manifest.studyVersion,
    studyKey,
  });
  const results = analyzeStudyResponses({
    manifest,
    studyKey,
    imported,
    orderStability,
  });
  await Promise.all([
    writeJson(path.join(studyDataDirectory, "aggregate-results.json"), results),
    writeJson(path.join(studyDataDirectory, "validation-summary.json"), {
      schemaVersion: 1,
      studyVersion: manifest.studyVersion,
      generatedAt: results.generatedAt,
      discoveredFiles: files.length,
      validExportFiles: imported.exports.length,
      validParticipants: results.participantCount,
      validResponses: results.validResponseCount,
      exclusions: results.exclusions,
    }),
    writeText(
      path.join(process.cwd(), "docs", "DAY_3_RESULTS.md"),
      buildDay3ResultsDocument(manifest, results),
    ),
  ]);
  process.stdout.write(
    `Analyzed ${files.length} files: ${results.participantCount} participants, ${results.primaryBaselineComparisonCount} primary comparisons, ${results.validResponseCount} total valid responses.\n`,
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : "Study analysis failed."}\n`);
  process.exitCode = 1;
});
