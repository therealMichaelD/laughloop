import { ComparisonView } from "@/components/ComparisonView";
import { FeedbackForm } from "@/components/FeedbackForm";
import { PunchUpControls } from "@/components/PunchUpControls";
import { RewriteComparison } from "@/components/RewriteComparison";
import { RunResult } from "@/components/RunResult";
import { StatusNotice } from "@/components/StatusNotice";
import {
  StudyEvidenceCard,
  type StudyEvidenceStatus,
} from "@/components/StudyEvidenceCard";
import { reviewedReplayOperation } from "@/lib/client/presentation";
import type {
  BusyState,
  RewriteState,
} from "@/lib/client/workflow";
import type {
  HumanFeedbackRecord,
  RequestMode,
  RewriteOperation,
} from "@/lib/schemas";
import {
  canCompareRuns,
  type AudienceRun,
  type RunPair,
  type RunSlot,
} from "@/lib/run";

type WorkflowResultsProps = {
  mode: RequestMode;
  runs: RunPair;
  comparisonOpen: boolean;
  comparisonAudienceName: string;
  generationErrors: Partial<Record<RunSlot, string>>;
  selectedCandidates: Partial<Record<RunSlot, string>>;
  rewriteTargetSlot: RunSlot;
  rewriteState?: RewriteState;
  busy?: BusyState;
  storageNotice: string;
  participantId: string;
  savedFeedbackCount: number;
  studyEvidence: StudyEvidenceStatus;
  onRetryPrimaryGeneration: () => void;
  onRunComparison: (primaryRun: AudienceRun) => void;
  onRetryComparisonGeneration: (primaryRun: AudienceRun) => void;
  onRetryEvaluation: (slot: RunSlot, run: AudienceRun) => void;
  onForceFresh: (
    slot: RunSlot,
    run: AudienceRun,
    primaryRun?: AudienceRun,
  ) => void;
  onSelectCandidate: (slot: RunSlot, candidateId: string) => void;
  onRewrite: (input: {
    operation: RewriteOperation;
    preserveLines: string[];
    maxWords: number;
  }) => void;
  onEditRewrite: (value: string) => void;
  onSaveFeedback: (record: HumanFeedbackRecord) => {
    ok: boolean;
    duplicate?: boolean;
    message?: string;
  };
  onExportFeedback: () => void;
  onClearFeedback: () => void;
};

export function WorkflowResults({
  mode,
  runs,
  comparisonOpen,
  comparisonAudienceName,
  generationErrors,
  selectedCandidates,
  rewriteTargetSlot,
  rewriteState,
  busy,
  storageNotice,
  participantId,
  savedFeedbackCount,
  studyEvidence,
  onRetryPrimaryGeneration,
  onRunComparison,
  onRetryComparisonGeneration,
  onRetryEvaluation,
  onForceFresh,
  onSelectCandidate,
  onRewrite,
  onEditRewrite,
  onSaveFeedback,
  onExportFeedback,
  onClearFeedback,
}: WorkflowResultsProps) {
  const isBusy = Boolean(busy);
  const primaryRun = runs.primary;
  const comparisonRun = runs.comparison;
  const comparableRuns =
    primaryRun &&
    comparisonRun &&
    canCompareRuns(primaryRun, comparisonRun)
      ? { primary: primaryRun, comparison: comparisonRun }
      : undefined;
  const rewriteRun = runs[rewriteTargetSlot];
  const rewriteCandidateId = selectedCandidates[rewriteTargetSlot];
  const rewriteCandidate = rewriteRun?.candidates.find(
    ({ id }) => id === rewriteCandidateId,
  );
  const rewriteEvaluation = rewriteRun?.evaluations.find(
    ({ candidateId }) => candidateId === rewriteCandidateId,
  );
  const visibleRewrite =
    rewriteState?.candidateId === rewriteCandidate?.id && rewriteState?.result
      ? rewriteState
      : undefined;
  const reviewedOperation =
    mode === "demo" && rewriteEvaluation
      ? reviewedReplayOperation(rewriteEvaluation)
      : undefined;

  return (
    <div
      className="results-shell"
      id="results"
    >
      <StudyEvidenceCard evidence={studyEvidence} />

      {storageNotice ? (
        <StatusNotice tone="error" title="Local storage notice">
          <p>{storageNotice}</p>
        </StatusNotice>
      ) : null}

      {busy?.stage === "generating" ? (
        <StatusNotice
          tone="info"
          title={`Gemma is writing ${busy.slot === "primary" ? "Room A" : "Room B"}`}
        >
          <p>
            Existing completed work remains visible until the new generation
            succeeds.
          </p>
        </StatusNotice>
      ) : null}

      {generationErrors.primary ? (
        <StatusNotice tone="error" title="Room A generation stopped safely">
          <p>{generationErrors.primary}</p>
          <button
            className="secondary-button"
            type="button"
            disabled={isBusy}
            onClick={onRetryPrimaryGeneration}
          >
            Retry generation
          </button>
        </StatusNotice>
      ) : null}

      {primaryRun && !comparableRuns ? (
        <RunResult
          run={primaryRun}
          label="Room A"
          selectedCandidateId={selectedCandidates.primary}
          onSelectCandidate={(candidateId) =>
            onSelectCandidate("primary", candidateId)
          }
          onRetryEvaluation={() =>
            onRetryEvaluation("primary", primaryRun)
          }
          onForceFresh={() => onForceFresh("primary", primaryRun)}
          busy={isBusy}
          winnerOnlySelection={mode === "demo"}
        />
      ) : null}

      {primaryRun?.status === "ready" &&
      !comparisonRun &&
      !comparisonOpen ? (
        <div className="compare-entry">
          <div>
            <p className="eyebrow">Make the thesis visible</p>
            <h2>Keep this premise. Change only the room.</h2>
            <p>Room B is already selected above: {comparisonAudienceName}.</p>
          </div>
          <button
            className="primary-button"
            type="button"
            disabled={isBusy}
            onClick={() => onRunComparison(primaryRun)}
          >
            Build Room B comparison
          </button>
        </div>
      ) : null}

      {generationErrors.comparison ? (
        <StatusNotice tone="error" title="Room B generation stopped safely">
          <p>{generationErrors.comparison}</p>
          <button
            className="secondary-button"
            type="button"
            disabled={isBusy || !primaryRun}
            onClick={() =>
              primaryRun && onRetryComparisonGeneration(primaryRun)
            }
          >
            Retry Room B
          </button>
        </StatusNotice>
      ) : null}

      {comparisonRun && !comparableRuns ? (
        <RunResult
          run={comparisonRun}
          label="Room B"
          selectedCandidateId={selectedCandidates.comparison}
          onSelectCandidate={(candidateId) =>
            onSelectCandidate("comparison", candidateId)
          }
          onRetryEvaluation={() =>
            onRetryEvaluation("comparison", comparisonRun)
          }
          onForceFresh={() =>
            onForceFresh("comparison", comparisonRun, primaryRun)
          }
          busy={isBusy}
          winnerOnlySelection={mode === "demo"}
        />
      ) : null}

      {comparableRuns ? (
        <>
          <ComparisonView
            primary={comparableRuns.primary}
            comparison={comparableRuns.comparison}
          />
          <details className="all-directions-details">
            <summary>Explore all six evaluated directions</summary>
            <p>
              Winners stay above for a fast read. Open this only to inspect,
              copy, or select another live direction.
            </p>
            <RunResult
              run={comparableRuns.primary}
              label="Room A details"
              selectedCandidateId={selectedCandidates.primary}
              onSelectCandidate={(candidateId) =>
                onSelectCandidate("primary", candidateId)
              }
              onRetryEvaluation={() =>
                onRetryEvaluation("primary", comparableRuns.primary)
              }
              onForceFresh={() =>
                onForceFresh("primary", comparableRuns.primary)
              }
              busy={isBusy}
              winnerOnlySelection={mode === "demo"}
            />
            <RunResult
              run={comparableRuns.comparison}
              label="Room B details"
              selectedCandidateId={selectedCandidates.comparison}
              onSelectCandidate={(candidateId) =>
                onSelectCandidate("comparison", candidateId)
              }
              onRetryEvaluation={() =>
                onRetryEvaluation("comparison", comparableRuns.comparison)
              }
              onForceFresh={() =>
                onForceFresh(
                  "comparison",
                  comparableRuns.comparison,
                  comparableRuns.primary,
                )
              }
              busy={isBusy}
              winnerOnlySelection={mode === "demo"}
            />
          </details>
        </>
      ) : null}

      {rewriteRun?.status === "ready" &&
      rewriteCandidate &&
      rewriteEvaluation ? (
        <PunchUpControls
          key={`${rewriteRun.runId}-${rewriteCandidate.id}-${mode}`}
          audienceName={rewriteRun.audience.name}
          candidate={rewriteCandidate}
          evaluation={rewriteEvaluation}
          busy={busy?.stage === "rewriting"}
          error={
            rewriteState?.status === "error" ? rewriteState.error : undefined
          }
          availableOperations={
            mode === "demo"
              ? reviewedOperation
                ? [reviewedOperation]
                : []
              : undefined
          }
          onRewrite={onRewrite}
        />
      ) : null}

      {visibleRewrite?.result && rewriteCandidate ? (
        <RewriteComparison
          original={rewriteCandidate}
          rewrite={visibleRewrite.result}
          editedText={
            visibleRewrite.editedText ?? visibleRewrite.result.rewrittenText
          }
          source={visibleRewrite.source ?? "live"}
          onEdit={onEditRewrite}
        />
      ) : null}

      {rewriteRun?.status === "ready" &&
      rewriteCandidate &&
      rewriteEvaluation ? (
        <FeedbackForm
          key={`${rewriteRun.runId}-${rewriteCandidate.id}`}
          participantId={participantId}
          audience={rewriteRun.audience}
          premise={rewriteRun.premise}
          candidate={rewriteCandidate}
          evaluation={rewriteEvaluation}
          rewrittenText={visibleRewrite?.editedText}
          rehearsal={mode === "demo"}
          savedCount={savedFeedbackCount}
          onSave={onSaveFeedback}
          onExport={onExportFeedback}
          onClear={onClearFeedback}
        />
      ) : null}

      {!primaryRun && !isBusy && !generationErrors.primary ? (
        <section className="empty-state">
          <span aria-hidden="true">↳</span>
          <p>
            Choose two rooms and compare. LaughLoop holds the premise constant
            so the room is the variable.
          </p>
        </section>
      ) : null}
    </div>
  );
}
