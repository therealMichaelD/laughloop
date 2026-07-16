"use client";

import { useState } from "react";

import type {
  CandidateEvaluation,
  JokeCandidate,
  RewriteOperation,
} from "@/lib/schemas";

export const OPERATION_LABELS: Record<RewriteOperation, string> = {
  shorten_setup: "Shorten the setup",
  increase_surprise: "Increase the surprise",
  add_specificity: "Add specificity",
  add_tag: "Add a tag",
  make_safer: "Make it safer for this room",
  make_bolder: "Make it bolder",
  preserve_wording: "Preserve my wording more closely",
  shift_point_of_view: "Shift the point of view",
  improve_spoken_rhythm: "Improve spoken rhythm",
};

type PunchUpControlsProps = {
  audienceName: string;
  candidate: JokeCandidate;
  evaluation: CandidateEvaluation;
  busy: boolean;
  error?: string;
  onRewrite: (input: {
    operation: RewriteOperation;
    preserveLines: string[];
    maxWords: number;
  }) => void;
};

export function PunchUpControls({
  audienceName,
  candidate,
  evaluation,
  busy,
  error,
  onRewrite,
}: PunchUpControlsProps) {
  const [operation, setOperation] =
    useState<RewriteOperation>("add_specificity");
  const [preserveText, setPreserveText] = useState("");
  const [maxWords, setMaxWords] = useState(60);

  return (
    <section className="punch-up-panel" aria-labelledby="punch-up-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Step 3 · Separate rewriter call</p>
          <h2 id="punch-up-title">Make one deliberate change</h2>
        </div>
        <p>Selected for {audienceName}</p>
      </div>
      <div className="selected-joke-preview">
        <strong>{candidate.mechanism.replaceAll("_", " ")}</strong>
        <p>{candidate.jokeText}</p>
        <small>Panel advice: {evaluation.revisionAdvice}</small>
      </div>
      <div className="rewrite-form-grid">
        <label htmlFor="rewrite-operation">
          <span>One punch-up operation</span>
          <select
            id="rewrite-operation"
            value={operation}
            disabled={busy}
            onChange={(event) =>
              setOperation(event.target.value as RewriteOperation)
            }
          >
            {Object.entries(OPERATION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="preserve-lines">
          <span>Wording to preserve (one line per row)</span>
          <textarea
            id="preserve-lines"
            rows={3}
            value={preserveText}
            maxLength={600}
            disabled={busy}
            onChange={(event) => setPreserveText(event.target.value)}
          />
        </label>
        <label htmlFor="max-words">
          <span>Maximum words</span>
          <input
            id="max-words"
            type="number"
            min={8}
            max={120}
            value={maxWords}
            disabled={busy}
            onChange={(event) => setMaxWords(Number(event.target.value))}
          />
        </label>
      </div>
      {error ? (
        <div className="inline-error" role="alert">
          <p>{error}</p>
          <p>
            The original and any previous rewrite are still here. Retry this
            operation or choose another one.
          </p>
        </div>
      ) : null}
      <button
        type="button"
        className="primary-button"
        disabled={busy}
        onClick={() =>
          onRewrite({
            operation,
            preserveLines: preserveText
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean),
            maxWords,
          })
        }
      >
        {busy ? "Applying one punch-up…" : error ? "Try this operation again" : "Rewrite once"}
      </button>
    </section>
  );
}
