import type { CandidateEvaluation, JokeCandidate } from "@/lib/schemas";

type EvaluationCardProps = {
  evaluation: CandidateEvaluation;
  candidate: JokeCandidate;
  selected?: boolean;
  onSelect?: () => void;
};

export function EvaluationCard({
  evaluation,
  candidate,
  selected,
  onSelect,
}: EvaluationCardProps) {
  return (
    <article
      className={
        evaluation.finalRank === 1
          ? "evaluation-card evaluation-card-winner"
          : "evaluation-card"
      }
    >
      <div className="rank-row">
        <div>
          <span className="rank-label">Rank {evaluation.finalRank}</span>
          <h3>{candidate.mechanism.replaceAll("_", " ")}</h3>
        </div>
        <div className="fit-score" aria-label="Estimated audience fit score">
          <strong>{evaluation.overallScore}</strong>
          <span>/ 100</span>
        </div>
      </div>

      <p className="ranked-joke">{candidate.jokeText}</p>

      <div className="metric-row" aria-label="Evaluation summary">
        <span>Fit median {evaluation.fitMedian}/5</span>
        <span>{evaluation.disagreementLabel} disagreement</span>
        <span>{evaluation.confidence} confidence</span>
        <span>{evaluation.aggregatedRisk} risk</span>
      </div>

      <dl className="evaluation-details">
        <div>
          <dt>Why it may work</dt>
          <dd>{evaluation.whyItMayWork}</dd>
        </div>
        <div>
          <dt>Why it may miss</dt>
          <dd>{evaluation.whyItMayFail}</dd>
        </div>
        <div className="revision-block">
          <dt>Revision advice</dt>
          <dd>{evaluation.revisionAdvice}</dd>
        </div>
      </dl>

      <details className="panel-details">
        <summary>See the three anonymous panel votes</summary>
        <div className="vote-list">
          {evaluation.panelVotes.map((vote) => (
            <section key={vote.panelistId} className="vote">
              <div className="vote-heading">
                <strong>{vote.panelistId.replaceAll("_", " ")}</strong>
                <span>Fit {vote.audienceFit}/5</span>
              </div>
              <p>{vote.panelistPerspective}</p>
              <p>{vote.reasoning}</p>
              <p className="vote-improvement">Try: {vote.improvement}</p>
            </section>
          ))}
        </div>
      </details>

      {onSelect ? (
        <button
          className={selected ? "select-joke-button selected" : "select-joke-button"}
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
        >
          {selected ? "Selected for punch-up" : "Select for punch-up"}
        </button>
      ) : null}
    </article>
  );
}
