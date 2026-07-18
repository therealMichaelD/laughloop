import { winnerForRun, type AudienceRun } from "@/lib/run";
import {
  estimatedFitLabel,
  panelAgreementLabel,
} from "@/lib/client/presentation";

type ComparisonViewProps = {
  primary: AudienceRun;
  comparison: AudienceRun;
};

function WinnerSummary({ run, label }: { run: AudienceRun; label: string }) {
  const winner = winnerForRun(run);
  if (!winner) return null;
  return (
    <article className="room-summary">
      <span className="eyebrow">{label}</span>
      <h3>{run.audience.name}</h3>
      <span className="mechanism-pill">
        {winner.candidate.mechanism.replaceAll("_", " ")}
      </span>
      <p className="ranked-joke">{winner.candidate.jokeText}</p>
      <div className="metric-row">
        <span>{estimatedFitLabel(winner.evaluation.fitMedian)} for this room</span>
        <span>
          {panelAgreementLabel(winner.evaluation.disagreementLabel)}
        </span>
        <span>{winner.evaluation.aggregatedRisk} risk</span>
      </div>
      <details className="winner-fit-details">
        <summary>Why this wins here</summary>
        <p>{winner.evaluation.whyItMayWork}</p>
      </details>
    </article>
  );
}

export function ComparisonView({ primary, comparison }: ComparisonViewProps) {
  const primaryWinner = winnerForRun(primary);
  const comparisonWinner = winnerForRun(comparison);
  const mechanismChanged =
    primaryWinner?.candidate.mechanism !== comparisonWinner?.candidate.mechanism;

  return (
    <section
      className="comparison-section"
      id="comparison"
      aria-labelledby="comparison-title"
    >
      <div className="section-heading">
        <div>
          <p className="eyebrow">Signature comparison</p>
          <h2 id="comparison-title">Same premise, different room</h2>
        </div>
        <p>
          {mechanismChanged
            ? "The winning mechanism changed with the room."
            : "The same mechanism won, but the framing and risk profile changed."}
        </p>
      </div>
      <div className="room-comparison-grid">
        <WinnerSummary run={primary} label="Room A" />
        <WinnerSummary run={comparison} label="Room B" />
      </div>
      <p className="transparency-note">
        Estimated fit is a Gemma-assisted room heuristic, not a laughter
        probability or a claim about every person in an audience.
      </p>
      <p className="baseline-note">
        Fair baseline: the blinded study uses the same Gemma model, premise,
        and comparable writer settings, but gives the generic joke no audience
        context, structural-diversity instruction, panel ranking, or revision
        advice.
      </p>
    </section>
  );
}
