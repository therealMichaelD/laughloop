import type {
  PublicStudyTrial,
  StudyTrialDraft,
} from "@/lib/study/schemas";

export type TrialDraft = StudyTrialDraft;

const ratings = [1, 2, 3, 4, 5] as const;

function ChoiceGroup({
  legend,
  name,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  value?: "left" | "right" | "tie";
  onChange: (value: "left" | "right" | "tie") => void;
}) {
  return (
    <fieldset className="study-choice-group">
      <legend>{legend}</legend>
      <div className="study-segmented">
        {(["left", "right", "tie"] as const).map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span>{option === "tie" ? "Tie / about the same" : `Joke ${option === "left" ? "A" : "B"}`}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function RatingGroup({
  side,
  value,
  onChange,
}: {
  side: "A" | "B";
  value?: 1 | 2 | 3 | 4 | 5;
  onChange: (value: 1 | 2 | 3 | 4 | 5) => void;
}) {
  return (
    <fieldset className="study-rating-group">
      <legend>Audience fit for joke {side}</legend>
      <div className="study-rating-options">
        {ratings.map((rating) => (
          <label key={rating}>
            <input
              type="radio"
              name={`fit-${side}`}
              value={rating}
              checked={value === rating}
              onChange={() => onChange(rating)}
            />
            <span>{rating}</span>
          </label>
        ))}
      </div>
      <div className="study-rating-scale" aria-hidden="true">
        <span>Weak fit</span><span>Strong fit</span>
      </div>
    </fieldset>
  );
}

export function PairwiseTrial({
  trial,
  draft,
  error,
  onChange,
}: {
  trial: PublicStudyTrial;
  draft: TrialDraft;
  error?: string;
  onChange: (draft: TrialDraft) => void;
}) {
  return (
    <section className="study-panel" aria-labelledby="trial-audience">
      <div className="study-context">
        <p className="eyebrow">Judge the described room</p>
        <h1 id="trial-audience">{trial.audience.name}</h1>
        <p>{trial.audience.venue}</p>
        <dl>
          <div><dt>Relationship</dt><dd>{trial.audience.relationship}</dd></div>
          <div><dt>Topic familiarity</dt><dd>{trial.audience.topicFamiliarity}</dd></div>
          <div><dt>Tone</dt><dd>{trial.audience.tonePreferences.join(", ")}</dd></div>
          <div><dt>Edge</dt><dd>{trial.audience.edgeTolerance}</dd></div>
        </dl>
        <div className="study-premise"><span>Premise</span>{trial.premise}</div>
      </div>

      <div className="study-joke-grid">
        {trial.candidates.map((candidate, index) => (
          <article className="study-joke-card" key={candidate.candidateId}>
            <span>Joke {index === 0 ? "A" : "B"}</span>
            <p>{candidate.jokeText}</p>
          </article>
        ))}
      </div>

      <div className="study-questions">
        <ChoiceGroup
          legend="Which joke would work better for this audience?"
          name={`preference-${trial.trialId}`}
          value={draft.preference}
          onChange={(preference) => onChange({ ...draft, preference })}
        />
        <div className="study-rating-grid">
          <RatingGroup
            side="A"
            value={draft.leftFitRating}
            onChange={(leftFitRating) => onChange({ ...draft, leftFitRating })}
          />
          <RatingGroup
            side="B"
            value={draft.rightFitRating}
            onChange={(rightFitRating) => onChange({ ...draft, rightFitRating })}
          />
        </div>
        <ChoiceGroup
          legend="Which joke feels more original?"
          name={`originality-${trial.trialId}`}
          value={draft.originalityChoice}
          onChange={(originalityChoice) => onChange({ ...draft, originalityChoice })}
        />
        <label className="study-comment">
          <span>Optional short comment</span>
          <textarea
            rows={3}
            maxLength={1000}
            value={draft.optionalComment}
            onChange={(event) =>
              onChange({ ...draft, optionalComment: event.target.value })
            }
          />
        </label>
      </div>
      {error ? <p className="study-error" role="alert">{error}</p> : null}
    </section>
  );
}
