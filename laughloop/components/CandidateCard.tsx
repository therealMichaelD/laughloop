import type { JokeCandidate, Mechanism } from "@/lib/schemas";

const MECHANISM_LABELS: Record<Mechanism, string> = {
  misdirection: "Misdirection",
  rule_of_three: "Rule of three",
  analogy_or_exaggeration: "Analogy / exaggeration",
  callback: "Callback",
  point_of_view_shift: "Point-of-view shift",
};

type CandidateCardProps = {
  candidate: JokeCandidate;
  position: number;
};

export function CandidateCard({ candidate, position }: CandidateCardProps) {
  return (
    <article className="candidate-card">
      <div className="card-kicker-row">
        <span className="eyebrow">Direction {position}</span>
        <span className="mechanism-pill">
          {MECHANISM_LABELS[candidate.mechanism]}
        </span>
      </div>
      <p className="joke-text">{candidate.jokeText}</p>
      <dl className="candidate-details">
        <div>
          <dt>Setup</dt>
          <dd>{candidate.setup}</dd>
        </div>
        <div>
          <dt>Turn</dt>
          <dd>{candidate.turn}</dd>
        </div>
        <div>
          <dt>Why this path</dt>
          <dd>{candidate.rationale}</dd>
        </div>
      </dl>
      <p className="timing-note">About {candidate.estimatedSeconds} seconds aloud</p>
    </article>
  );
}
