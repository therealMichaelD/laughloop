import { winnerForRun, type AudienceRun } from "@/lib/run";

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
        <span>Estimated fit {winner.evaluation.overallScore}/100</span>
        <span>{winner.evaluation.disagreementLabel} disagreement</span>
        <span>{winner.evaluation.aggregatedRisk} risk</span>
      </div>
      <p>{winner.evaluation.whyItMayWork}</p>
    </article>
  );
}

export function ComparisonView({ primary, comparison }: ComparisonViewProps) {
  const primaryWinner = winnerForRun(primary);
  const comparisonWinner = winnerForRun(comparison);
  const mechanismChanged =
    primaryWinner?.candidate.mechanism !== comparisonWinner?.candidate.mechanism;

  return (
    <section className="comparison-section" aria-labelledby="comparison-title">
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
        These scores are heuristics within each simulated room, not calibrated
        laughter probabilities or claims about every person in that audience.
      </p>
    </section>
  );
}
