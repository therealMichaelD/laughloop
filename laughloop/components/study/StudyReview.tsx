import type { StudyAssignment } from "@/lib/study/schemas";

export function StudyReview({
  assignment,
  answeredTrialIds,
  onEdit,
  onComplete,
}: {
  assignment: StudyAssignment;
  answeredTrialIds: Set<string>;
  onEdit: (index: number) => void;
  onComplete: () => void;
}) {
  return (
    <section className="study-panel study-review" aria-labelledby="review-title">
      <p className="eyebrow">Review</p>
      <h1 id="review-title">All required answers are complete</h1>
      <p>Review any comparison before creating your anonymous export.</p>
      <ol>
        {assignment.trials.map((trial, index) => (
          <li key={trial.trialId}>
            <span>
              {trial.audience.name} · {answeredTrialIds.has(trial.trialId) ? "Complete" : "Missing"}
            </span>
            <button type="button" className="text-button" onClick={() => onEdit(index)}>
              Review comparison {index + 1}
            </button>
          </li>
        ))}
      </ol>
      <button className="primary-button" type="button" onClick={onComplete}>
        Finish and prepare export
      </button>
    </section>
  );
}
