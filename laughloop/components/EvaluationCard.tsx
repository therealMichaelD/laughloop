"use client";

import { useState } from "react";

import {
  estimatedFitLabel,
  panelAgreementLabel,
} from "@/lib/client/presentation";
import type { CandidateEvaluation, JokeCandidate } from "@/lib/schemas";

type EvaluationCardProps = {
  evaluation: CandidateEvaluation;
  candidate: JokeCandidate;
  selected?: boolean;
  onSelect?: () => void;
  canSelect?: boolean;
};

export function EvaluationCard({
  evaluation,
  candidate,
  selected,
  onSelect,
  canSelect = true,
}: EvaluationCardProps) {
  const [copyStatus, setCopyStatus] = useState("");
  const [isOpen, setIsOpen] = useState(evaluation.finalRank === 1);
  const fitLabel = estimatedFitLabel(evaluation.fitMedian);
  const agreementLabel = panelAgreementLabel(evaluation.disagreementLabel);

  async function copyCandidate() {
    try {
      await navigator.clipboard.writeText(candidate.jokeText);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Select the joke text to copy");
    }
  }

  return (
    <details
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
      className={
        evaluation.finalRank === 1
          ? "evaluation-card evaluation-card-winner"
          : "evaluation-card"
      }
    >
      <summary className="rank-row">
        <div>
          <span className="rank-label">
            {evaluation.finalRank === 1
              ? "Room pick"
              : `Direction ${evaluation.finalRank}`}
          </span>
          <h3>{candidate.mechanism.replaceAll("_", " ")}</h3>
        </div>
        <div className="fit-label" aria-label={`Estimated audience fit: ${fitLabel}`}>
          <strong>{fitLabel}</strong>
          <span>estimated audience fit</span>
        </div>
      </summary>

      <div className="evaluation-card-content">
        <p className="ranked-joke">{candidate.jokeText}</p>

        <div className="metric-row" aria-label="Evaluation summary">
          <span>{agreementLabel}</span>
          <span>{evaluation.aggregatedRisk} risk</span>
          <span>About {candidate.estimatedSeconds}s aloud</span>
        </div>

        <div className="candidate-action-row">
          <button
            className="secondary-button"
            type="button"
            onClick={copyCandidate}
          >
            Copy
          </button>
          {onSelect ? (
            <button
              className={
                selected
                  ? "select-joke-button selected"
                  : "select-joke-button"
              }
              type="button"
              onClick={onSelect}
              aria-pressed={selected}
              disabled={!canSelect}
              title={
                canSelect
                  ? undefined
                  : "Reviewed replay punch-up is cached for the winning direction only."
              }
            >
              {selected
                ? "Selected for punch-up"
                : canSelect
                  ? "Select"
                  : "Winner-only replay"}
            </button>
          ) : null}
          <span className="copy-status" role="status">
            {copyStatus}
          </span>
        </div>

        <details className="panel-details">
          <summary>Why this fits</summary>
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
              <dt>Best next move</dt>
              <dd>{evaluation.revisionAdvice}</dd>
            </div>
          </dl>
          <details className="vote-details">
            <summary>Three anonymous panel viewpoints</summary>
            <div className="vote-list">
              {evaluation.panelVotes.map((vote) => (
                <section key={vote.panelistId} className="vote">
                  <div className="vote-heading">
                    <strong>{vote.panelistId.replaceAll("_", " ")}</strong>
                    <span>{estimatedFitLabel(vote.audienceFit)}</span>
                  </div>
                  <p>{vote.panelistPerspective}</p>
                  <p>{vote.reasoning}</p>
                  <p className="vote-improvement">Try: {vote.improvement}</p>
                </section>
              ))}
            </div>
          </details>
        </details>
      </div>
    </details>
  );
}
