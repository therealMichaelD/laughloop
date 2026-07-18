import path from "node:path";

import { buildStimulusReviewDocument } from "@/lib/study/review-document";
import { StudyManifestSchema } from "@/lib/study/schemas";
import { readJson, studyDataDirectory, writeText } from "@/scripts/study-io";

async function main() {
  const manifest = StudyManifestSchema.parse(
    await readJson(path.join(studyDataDirectory, "study-manifest.json")),
  );
  await writeText(
    path.join(process.cwd(), "docs", "STUDY_STIMULUS_REVIEW.md"),
    buildStimulusReviewDocument(manifest),
  );
  process.stdout.write(
    `Generated the owner review packet for ${manifest.trials.length} ${manifest.status} trials.\n`,
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : "Study review generation failed."}\n`);
  process.exitCode = 1;
});
