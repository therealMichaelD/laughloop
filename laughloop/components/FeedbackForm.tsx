"use client";

import { useState } from "react";

import { feedbackVariantForRewrite } from "@/lib/client/presentation";
import type {
  AudienceProfile,
  CandidateEvaluation,
  HumanFeedbackRecord,
  JokeCandidate,
} from "@/lib/schemas";

type FeedbackFormProps = {
  participantId: string;
  audience: AudienceProfile;
  premise: string;
  candidate: JokeCandidate;
  evaluation: CandidateEvaluation;
  rewrittenText?: string;
  rehearsal?: boolean;
  savedCount: number;
  onSave: (record: HumanFeedbackRecord) => {
    ok: boolean;
    duplicate?: boolean;
    message?: string;
  };
  onExport: () => void;
  onClear: () => void;
};

export function FeedbackForm({
  participantId,
  audience,
  premise,
  candidate,
  evaluation,
  rewrittenText,
  rehearsal = false,
  savedCount,
  onSave,
  onExport,
  onClear,
}: FeedbackFormProps) {
  const [variantChoice, setVariantChoice] = useState<{
    variant: "original" | "rewritten";
    rewriteText: string | undefined;
  }>({
    variant: rewrittenText ? "rewritten" : "original",
    rewriteText: rewrittenText,
  });
  const [reactionRating, setReactionRating] = useState(3);
  const [wouldUse, setWouldUse] = useState(true);
  const [predictionComparison, setPredictionComparison] =
    useState<"weaker" | "matched" | "stronger">("matched");
  const [outcome, setOutcome] =
    useState<"silence" | "smile" | "chuckle" | "laugh" | "strong_laugh">(
      "chuckle",
    );
  const [comment, setComment] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const variant = feedbackVariantForRewrite(variantChoice, rewrittenText);

  const testedText =
    variant === "rewritten" && rewrittenText
      ? rewrittenText
      : candidate.jokeText;

  function save() {
    const result = onSave({
      id: crypto.randomUUID(),
      anonymousParticipantId: participantId,
      createdAt: new Date().toISOString(),
      audience,
      premise,
      candidateId: candidate.id,
      jokeVariant: variant,
      jokeText: testedText,
      predictedRank: evaluation.finalRank,
      estimatedFit: evaluation.overallScore,
      reactionRating,
      wouldUse,
      predictionComparison,
      outcome,
      comment: comment.trim() || undefined,
    });

    setSaveStatus(
      result.ok
        ? result.duplicate
          ? "That same feedback record is already saved."
          : "Feedback saved in this browser."
        : result.message ?? "Browser storage failed. Export this record now if needed.",
    );
  }

  return (
    <section
      className="feedback-panel"
      id="feedback"
      aria-labelledby="feedback-title"
    >
      <div className="section-heading">
        <div>
          <p className="eyebrow">Step 4 · Close the loop</p>
          <h2 id="feedback-title">What happened in the room?</h2>
        </div>
        <p>
          {rehearsal
            ? "Reviewed replay · rehearsal state is not saved"
            : `${savedCount} locally saved record${savedCount === 1 ? "" : "s"}`}
        </p>
      </div>

      <p className="transparency-note">
        {rehearsal
          ? "This replay is isolated from your live workspace and feedback records. Return to live mode to record a real reaction."
          : "Feedback helps compare Gemma-assisted estimates with real reactions. It does not create an objective universal measure of humor."}
      </p>

      <div className="feedback-context">
        <strong>{audience.name}</strong>
        <span>
          {rehearsal
            ? "Rehearsal only · no record"
            : `Anonymous ID: ${participantId || "loading…"}`}
        </span>
        <p>{testedText}</p>
      </div>

      {rewrittenText ? (
        <fieldset className="variant-choice">
          <legend>Which version did people hear?</legend>
          <label>
            <input
              type="radio"
              name="joke-variant"
              checked={variant === "original"}
              onChange={() =>
                setVariantChoice({
                  variant: "original",
                  rewriteText: rewrittenText,
                })
              }
            />
            Original
          </label>
          <label>
            <input
              type="radio"
              name="joke-variant"
              checked={variant === "rewritten"}
              onChange={() =>
                setVariantChoice({
                  variant: "rewritten",
                  rewriteText: rewrittenText,
                })
              }
            />
            Human-edited rewrite
          </label>
        </fieldset>
      ) : null}

      <div className="feedback-grid">
        <label htmlFor="reaction-rating">
          <span>Reaction rating</span>
          <select
            id="reaction-rating"
            value={reactionRating}
            onChange={(event) => setReactionRating(Number(event.target.value))}
          >
            {[1, 2, 3, 4, 5].map((rating) => (
              <option key={rating} value={rating}>
                {rating} / 5
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="outcome">
          <span>Observed outcome</span>
          <select
            id="outcome"
            value={outcome}
            onChange={(event) =>
              setOutcome(event.target.value as typeof outcome)
            }
          >
            <option value="silence">Silence</option>
            <option value="smile">Smile</option>
            <option value="chuckle">Chuckle</option>
            <option value="laugh">Laugh</option>
            <option value="strong_laugh">Strong laugh</option>
          </select>
        </label>
        <label htmlFor="prediction-comparison">
          <span>Compared with the estimate</span>
          <select
            id="prediction-comparison"
            value={predictionComparison}
            onChange={(event) =>
              setPredictionComparison(
                event.target.value as typeof predictionComparison,
              )
            }
          >
            <option value="weaker">Weaker than expected</option>
            <option value="matched">Roughly matched</option>
            <option value="stronger">Stronger than expected</option>
          </select>
        </label>
        <label htmlFor="would-use">
          <span>Would you use it?</span>
          <select
            id="would-use"
            value={wouldUse ? "yes" : "no"}
            onChange={(event) => setWouldUse(event.target.value === "yes")}
          >
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
        <label className="wide-field" htmlFor="feedback-comment">
          <span>Optional comment</span>
          <textarea
            id="feedback-comment"
            rows={3}
            maxLength={1000}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
        </label>
      </div>

      <div className="feedback-actions">
        <button
          type="button"
          className="primary-button"
          onClick={save}
          disabled={!participantId || rehearsal}
        >
          {rehearsal ? "Rehearsal — not saved" : "Save reaction"}
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={onExport}
          disabled={savedCount === 0 || rehearsal}
        >
          Export valid JSON
        </button>
        <button
          type="button"
          className="text-button danger-text"
          onClick={onClear}
          disabled={savedCount === 0 || rehearsal}
        >
          Clear local feedback
        </button>
        <span role="status">{saveStatus}</span>
      </div>
      <p className="field-help">
        Records remain in this browser until you export or explicitly clear them.
        No names or email addresses are collected.
      </p>
    </section>
  );
}
