import { CandidateCard } from "@/components/CandidateCard";
import { EvaluationCard } from "@/components/EvaluationCard";
import { StatusNotice } from "@/components/StatusNotice";
import type { AudienceRun } from "@/lib/run";

type RunResultProps = {
  run: AudienceRun;
  label: string;
  selectedCandidateId?: string;
  onSelectCandidate: (candidateId: string) => void;
  onRetryEvaluation: () => void;
  onForceFresh: () => void;
  busy: boolean;
  winnerOnlySelection?: boolean;
};

const SOURCE_LABELS: Record<AudienceRun["source"], string> = {
  live: "Live Gemma result",
  session_cache: "Reused this session's validated result",
  golden_demo: "Reviewed offline replay",
};

export function RunResult({
  run,
  label,
  selectedCandidateId,
  onSelectCandidate,
  onRetryEvaluation,
  onForceFresh,
  busy,
  winnerOnlySelection = false,
}: RunResultProps) {
  const hasEvaluations = run.evaluations.length === 3;

  return (
    <section className="run-result" aria-label={`${label}: ${run.audience.name}`}>
      <div className="run-header">
        <div>
          <span className="eyebrow">{label}</span>
          <h2>{run.audience.name}</h2>
          <p>{run.audience.venue}</p>
        </div>
        <div className={`source-badge source-${run.source}`}>
          {SOURCE_LABELS[run.source]}
        </div>
      </div>

      {!hasEvaluations ? (
        <div className="candidate-grid">
          {run.candidates.map((candidate, index) => (
            <CandidateCard
              key={candidate.id}
              candidate={candidate}
              position={index + 1}
            />
          ))}
        </div>
      ) : null}

      {run.status === "evaluating" ? (
        <StatusNotice tone="info" title="A separate panel is reading this room">
          <p>
            Candidate identities were replaced with fresh opaque IDs and shuffled
            before the evaluator saw them.
          </p>
        </StatusNotice>
      ) : null}

      {run.status === "evaluation_error" ? (
        <StatusNotice tone="error" title="The candidates are safe; ranking failed">
          <p>{run.evaluationError}</p>
          <button
            className="secondary-button"
            type="button"
            onClick={onRetryEvaluation}
            disabled={busy}
          >
            Retry blinded ranking
          </button>
        </StatusNotice>
      ) : null}

      {hasEvaluations ? (
        <>
          <div className="evaluated-directions-heading">
            <p>
              The same three directions, now ordered by a separate blinded
              panel. Open only the reasoning you want.
            </p>
          </div>
          <div className="evaluated-direction-grid">
          {[...run.evaluations]
            .sort((left, right) => left.finalRank - right.finalRank)
            .map((evaluation) => {
              const candidate = run.candidates.find(
                ({ id }) => id === evaluation.candidateId,
              );
              return candidate ? (
                <EvaluationCard
                  key={evaluation.candidateId}
                  evaluation={evaluation}
                  candidate={candidate}
                  selected={selectedCandidateId === candidate.id}
                  onSelect={() => onSelectCandidate(candidate.id)}
                  canSelect={
                    !winnerOnlySelection || evaluation.finalRank === 1
                  }
                />
              ) : null;
            })}
          </div>
        </>
      ) : null}

      <div className="run-footer">
        <p>
          Model: {run.model}. Estimated fit is a product heuristic, not an
          objective funniness score.
        </p>
        {run.source !== "golden_demo" ? (
          <button
            type="button"
            className="text-button"
            onClick={onForceFresh}
            disabled={busy}
          >
            Force a fresh live run
          </button>
        ) : null}
      </div>
    </section>
  );
}
