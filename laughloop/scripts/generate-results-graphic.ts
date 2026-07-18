import path from "node:path";

import {
  assertResultsGraphicAllowed,
  SYNTHETIC_RESULTS_WATERMARK,
} from "@/lib/study/graphic-safety";
import { AggregateStudyResultsSchema } from "@/lib/study/schemas";
import { readJson, studyDataDirectory, writeText } from "@/scripts/study-io";

function escapeXml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  })[character] ?? character);
}

function graphic(input: {
  participantCount: number;
  primaryCount: number;
  laughLoopWins: number;
  baselineWins: number;
  ties: number;
  winRate: number;
  fitDifference: number;
  preview: boolean;
}) {
  const total = Math.max(1, input.primaryCount);
  const chartWidth = 940;
  const llWidth = (input.laughLoopWins / total) * chartWidth;
  const baselineWidth = (input.baselineWins / total) * chartWidth;
  const tieWidth = (input.ties / total) * chartWidth;
  const watermark = input.preview
    ? `<text x="700" y="82" text-anchor="middle" font-size="32" font-weight="800" fill="#8f341f">${SYNTHETIC_RESULTS_WATERMARK}</text>`
    : "";
  const title = input.preview
    ? "Synthetic preview of the blinded audience-fit study graphic"
    : "Blinded audience-fit study";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="760" viewBox="0 0 1400 760" role="img" aria-labelledby="title desc">
  <title id="title">${escapeXml(title)}</title>
  <desc id="desc">${input.participantCount} participants completed ${input.primaryCount} primary comparisons. LaughLoop had ${input.laughLoopWins} wins, the generic baseline had ${input.baselineWins} wins, and there were ${input.ties} ties.</desc>
  <rect width="1400" height="760" rx="34" fill="#f4f0e7"/>
  ${watermark}
  <text x="90" y="120" font-family="Inter, system-ui, sans-serif" font-size="24" font-weight="800" letter-spacing="2" fill="#1d6548">BLINDED AUDIENCE-FIT STUDY</text>
  <text x="90" y="190" font-family="Georgia, serif" font-size="56" fill="#17201b">Did the room-matched selection win?</text>
  <text x="90" y="248" font-family="Inter, system-ui, sans-serif" font-size="26" fill="#657069">${input.participantCount} participants · ${input.primaryCount} primary comparisons · ties reported separately</text>
  <g transform="translate(90 315)">
    <rect width="940" height="72" rx="14" fill="#d9d4c8"/>
    <rect width="${llWidth.toFixed(2)}" height="72" rx="14" fill="#1d6548"/>
    <rect x="${llWidth.toFixed(2)}" width="${baselineWidth.toFixed(2)}" height="72" fill="#9db5ab"/>
    <rect x="${(llWidth + baselineWidth).toFixed(2)}" width="${tieWidth.toFixed(2)}" height="72" rx="14" fill="#d8ee78"/>
    <text x="0" y="118" font-family="Inter, system-ui, sans-serif" font-size="24" font-weight="800" fill="#17201b">LaughLoop ${input.laughLoopWins}</text>
    <text x="340" y="118" font-family="Inter, system-ui, sans-serif" font-size="24" font-weight="800" fill="#17201b">Generic baseline ${input.baselineWins}</text>
    <text x="730" y="118" font-family="Inter, system-ui, sans-serif" font-size="24" font-weight="800" fill="#17201b">Ties ${input.ties}</text>
  </g>
  <g transform="translate(1090 300)">
    <circle cx="115" cy="115" r="112" fill="#124332"/>
    <text x="115" y="105" text-anchor="middle" font-family="Georgia, serif" font-size="56" fill="#fffdf8">${(input.winRate * 100).toFixed(1)}%</text>
    <text x="115" y="143" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="18" fill="#dff3e8">win rate</text>
    <text x="115" y="168" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="18" fill="#dff3e8">excluding ties</text>
  </g>
  <g transform="translate(90 515)">
    <rect width="1220" height="88" rx="16" fill="#fffdf8" stroke="#d9d4c8" stroke-width="2"/>
    <text x="28" y="37" font-family="Inter, system-ui, sans-serif" font-size="19" font-weight="800" fill="#1d6548">MEAN PAIRED AUDIENCE-FIT DIFFERENCE</text>
    <text x="28" y="68" font-family="Inter, system-ui, sans-serif" font-size="25" fill="#17201b">LaughLoop − baseline: ${input.fitDifference >= 0 ? "+" : ""}${input.fitDifference.toFixed(2)} points on the 1–5 scale</text>
  </g>
  <text x="90" y="675" font-family="Inter, system-ui, sans-serif" font-size="21" fill="#657069">Small anonymous convenience sample; results describe this study, not universal humor preference.</text>
  <text x="90" y="712" font-family="Inter, system-ui, sans-serif" font-size="18" fill="#657069">Generated from data/study/aggregate-results.json · ties excluded only from the displayed win-rate denominator</text>
</svg>`;
}

async function main() {
  const preview = process.argv.includes("--preview");
  const results = AggregateStudyResultsSchema.parse(
    await readJson(path.join(studyDataDirectory, "aggregate-results.json")),
  );
  const values = preview
    ? {
        participantCount: 10,
        primaryCount: 60,
        laughLoopWins: 34,
        baselineWins: 20,
        ties: 6,
        winRate: 34 / 54,
        fitDifference: 0.42,
        preview: true,
      }
    : {
        participantCount: results.participantCount,
        primaryCount: results.primaryBaselineComparisonCount,
        laughLoopWins: results.laughLoopWins,
        baselineWins: results.baselineWins,
        ties: results.ties,
        winRate: results.laughLoopWinRateExcludingTies ?? 0,
        fitDifference: results.meanAudienceFitDifference ?? 0,
        preview: false,
      };
  assertResultsGraphicAllowed(
    {
      participantCount: values.participantCount,
      primaryBaselineComparisonCount: values.primaryCount,
    },
    preview,
  );
  const filename = preview ? "results-preview.svg" : "results.svg";
  await writeText(path.join(process.cwd(), "public", filename), graphic(values));
  process.stdout.write(`Generated public/${filename}.\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : "Results graphic generation failed."}\n`);
  process.exitCode = 1;
});
