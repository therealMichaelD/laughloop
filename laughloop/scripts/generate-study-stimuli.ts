import { loadEnvConfig } from "@next/env";
import path from "node:path";

import { AUDIENCE_PRESETS } from "@/lib/audience";
import { DEFAULT_MODEL_ID, PROMPT_VERSIONS } from "@/lib/pipeline-config";
import { textSimilarity } from "@/lib/schemas";
import { generateGenericBaseline } from "@/lib/server/baseline";
import { evaluateCandidates } from "@/lib/server/evaluator";
import { getGemmaModel } from "@/lib/server/gemma";
import { writeCandidates } from "@/lib/server/writer";
import {
  PROTOCOL_VERSION,
  STUDY_PROMPT_VERSIONS,
  STUDY_VERSION,
} from "@/lib/study/config";
import { buildPublicStudyArtifacts } from "@/lib/study/public-packet";
import { buildStimulusReviewDocument } from "@/lib/study/review-document";
import {
  OrderStabilityPlanSchema,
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

const cells = [
  ["ai-confidence", "My AI assistant is extremely confident even when it is wrong.", "nyc-tech-meetup"],
  ["video-silence", "Video meetings make every awkward silence feel scheduled.", "corporate-all-hands"],
  ["self-checkout", "Grocery self-checkout turned customers into unpaid employees.", "family-dinner"],
  ["group-chat", "Group chats can discuss dinner for an hour without choosing a restaurant.", "college-open-mic"],
  ["delivery-fees", "Delivery apps reveal the true price only after you are emotionally committed.", "family-dinner"],
  ["smart-home", "Smart-home devices misunderstand the simplest request with complete confidence.", "nyc-tech-meetup"],
  ["password-rules", "Password rules ask for a symbol, a number, and a minor administrative miracle.", "corporate-all-hands"],
  ["office-fridge", "The shared office refrigerator is an archaeology exhibit with a light bulb.", "college-open-mic"],
  ["calendar-scheduling", "Scheduling a meeting takes longer than the meeting.", "corporate-all-hands"],
  ["autocorrect-tone", "Autocorrect can turn a friendly text into a formal complaint.", "family-dinner"],
  ["streaming-choice", "Streaming services offer thousands of choices so I can rewatch the same show.", "college-open-mic"],
  ["camera-etiquette", "Remote-work camera etiquette makes everyone pretend not to notice the laundry.", "nyc-tech-meetup"],
] as const;

function sourceCandidate(input: {
  id: string;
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
    candidateId: `study-source-${input.id}`,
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

async function main() {
  const manifestPath = path.join(studyDataDirectory, "study-manifest.json");
  const existing = StudyManifestSchema.parse(await readJson(manifestPath));
  if (existing.status === "approved") {
    throw new Error("Refusing to overwrite an approved study manifest.");
  }
  if (existing.trials.length > 0 && !process.argv.includes("--replace-drafts")) {
    throw new Error("Draft stimuli already exist. Pass --replace-drafts to regenerate all drafts.");
  }

  const primaryTrials: StudyManifestTrial[] = [];
  const predictorTrials: StudyManifestTrial[] = [];
  const stabilitySets: Array<{
    setId: string;
    premise: string;
    audience: (typeof AUDIENCE_PRESETS)[keyof typeof AUDIENCE_PRESETS];
    candidates: Awaited<ReturnType<typeof writeCandidates>>;
    permutations: [[number, number, number], [number, number, number]];
  }> = [];

  for (const [index, [premiseId, premise, audienceId]] of cells.entries()) {
    process.stdout.write(`Generating frozen drafts for premise-${premiseId} (${index + 1}/${cells.length})…\n`);
    const audience = AUDIENCE_PRESETS[audienceId];
    const [candidates, firstBaseline] = await Promise.all([
      writeCandidates(premise, audience),
      generateGenericBaseline(premise),
    ]);
    const evaluations = await evaluateCandidates(premise, audience, candidates);
    const ranked = [...evaluations].sort((left, right) => left.finalRank - right.finalRank);
    const winnerEvaluation = ranked[0];
    const winner = candidates.find(({ id }) => id === winnerEvaluation.candidateId);
    if (!winner) throw new Error(`Could not map the winner for premise-${premiseId}.`);

    let baseline = firstBaseline;
    if (textSimilarity(winner.jokeText, baseline.jokeText) >= 0.72) {
      baseline = await generateGenericBaseline(premise);
    }
    if (textSimilarity(winner.jokeText, baseline.jokeText) >= 0.72) {
      throw new Error(`Baseline remained too similar for premise-${premiseId}; no trial was frozen.`);
    }

    const cellNumber = String(index + 1).padStart(2, "0");
    primaryTrials.push({
      trialId: `trial-${cellNumber}`,
      comparisonKind: "baseline",
      premiseId: `premise-${premiseId}`,
      premise,
      audienceId,
      audienceSnapshot: audience,
      candidateA: sourceCandidate({
        id: `${cellNumber}-candidate-a`,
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
        id: `${cellNumber}-candidate-b`,
        source: "generic_baseline",
        jokeText: baseline.jokeText,
        promptVersion: STUDY_PROMPT_VERSIONS.genericBaseline,
      }),
      reviewStatus: "draft",
    });

    if (index < 6) {
      const lowerEvaluation = ranked[2];
      const lowerCandidate = candidates.find(({ id }) => id === lowerEvaluation.candidateId);
      if (!lowerCandidate) throw new Error(`Could not map the predictor pair for premise-${premiseId}.`);
      predictorTrials.push({
        trialId: `trial-${String(cells.length + index + 1).padStart(2, "0")}`,
        comparisonKind: "predictor_validation",
        premiseId: `premise-${premiseId}-predictor`,
        premise,
        audienceId,
        audienceSnapshot: audience,
        candidateA: sourceCandidate({
          id: `predictor-${cellNumber}-candidate-a`,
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
          id: `predictor-${cellNumber}-candidate-b`,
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
      });
      stabilitySets.push({
        setId: `stability-${premiseId}`,
        premise,
        audience,
        candidates: candidates as [
          (typeof candidates)[number],
          (typeof candidates)[number],
          (typeof candidates)[number],
        ],
        permutations:
          index % 2 === 0
            ? [[0, 1, 2], [2, 0, 1]]
            : [[1, 2, 0], [0, 2, 1]],
      });
    }
  }

  const createdAt = new Date().toISOString();
  const manifest = StudyManifestSchema.parse({
    schemaVersion: 1,
    studyVersion: STUDY_VERSION,
    title: "LaughLoop blinded audience-fit study",
    createdAt,
    model: getGemmaModel() || DEFAULT_MODEL_ID,
    status: "draft",
    protocolVersion: PROTOCOL_VERSION,
    trials: [...primaryTrials, ...predictorTrials],
  });
  const plan = OrderStabilityPlanSchema.parse({
    schemaVersion: 1,
    studyVersion: STUDY_VERSION,
    plannedAt: createdAt,
    model: getGemmaModel(),
    promptVersion: PROMPT_VERSIONS.evaluator,
    sets: stabilitySets,
  });
  const blindingSecret = await readOrCreateStudyBlindingSecret();
  const { publicPacket, studyKey } = buildPublicStudyArtifacts(
    manifest,
    blindingSecret,
  );

  await Promise.all([
    writeJson(manifestPath, manifest),
    writeJson(path.join(studyDataDirectory, "public-packet.json"), publicPacket),
    writeJson(path.join(studyDataDirectory, "study-key.json"), studyKey),
    writeJson(path.join(studyDataDirectory, "order-stability-plan.json"), plan),
    writeText(
      path.join(process.cwd(), "docs", "STUDY_STIMULUS_REVIEW.md"),
      buildStimulusReviewDocument(manifest),
    ),
  ]);
  process.stdout.write(`Generated ${primaryTrials.length} primary and ${predictorTrials.length} predictor draft trials. Public packet remains empty pending human approval.\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : "Study generation failed."}\n`);
  process.exitCode = 1;
});
