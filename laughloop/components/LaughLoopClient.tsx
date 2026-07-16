"use client";

import { type FormEvent, useState } from "react";

import { CandidateCard } from "@/components/CandidateCard";
import { EvaluationCard } from "@/components/EvaluationCard";
import { StatusNotice } from "@/components/StatusNotice";
import { EXAMPLE_PREMISE } from "@/lib/audience";
import type {
  CandidateEvaluation,
  EvaluateResponse,
  GenerateResponse,
  JokeCandidate,
} from "@/lib/schemas";

const REQUEST_TIMEOUT_MS = 58_000;

class RequestError extends Error {}

async function postJson<T>(path: string, body: unknown) {
  const controller = new AbortController();
  const timeout = window.setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS,
  );

  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const payload = (await response.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;

    if (!response.ok) {
      throw new RequestError(
        payload?.error?.message ?? "The request could not be completed.",
      );
    }

    return payload as T;
  } catch (error) {
    if (error instanceof RequestError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new RequestError(
        "The request timed out. Your premise and existing results are still here.",
      );
    }
    throw new RequestError(
      "Could not reach the LaughLoop server. Check that it is running and try again.",
    );
  } finally {
    window.clearTimeout(timeout);
  }
}

export function LaughLoopClient() {
  const [premise, setPremise] = useState(EXAMPLE_PREMISE);
  const [activePremise, setActivePremise] = useState("");
  const [candidates, setCandidates] = useState<JokeCandidate[]>([]);
  const [evaluations, setEvaluations] = useState<CandidateEvaluation[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [evaluationError, setEvaluationError] = useState("");

  const isBusy = isGenerating || isEvaluating;

  async function runEvaluation(
    nextPremise: string,
    nextCandidates: JokeCandidate[],
  ) {
    setIsEvaluating(true);
    setEvaluationError("");

    try {
      const response = await postJson<EvaluateResponse>("/api/evaluate", {
        premise: nextPremise,
        audienceProfileId: "nyc-tech-meetup",
        candidates: nextCandidates,
      });
      setEvaluations(response.evaluations);
    } catch (error) {
      setEvaluationError(
        error instanceof Error
          ? error.message
          : "The audience ranking could not be completed.",
      );
    } finally {
      setIsEvaluating(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedPremise = premise.trim();
    if (submittedPremise.length < 3) {
      setGenerationError("Enter a premise with at least 3 characters.");
      return;
    }

    setIsGenerating(true);
    setGenerationError("");

    try {
      const response = await postJson<GenerateResponse>("/api/generate", {
        premise: submittedPremise,
        audienceProfileId: "nyc-tech-meetup",
      });
      setActivePremise(submittedPremise);
      setCandidates(response.candidates);
      setEvaluations([]);
      setEvaluationError("");
      setIsGenerating(false);
      await runEvaluation(submittedPremise, response.candidates);
    } catch (error) {
      setGenerationError(
        error instanceof Error
          ? error.message
          : "The jokes could not be generated.",
      );
      setIsGenerating(false);
    }
  }

  async function retryEvaluation() {
    if (candidates.length !== 3 || !activePremise) return;
    await runEvaluation(activePremise, candidates);
  }

  return (
    <main>
      <section className="hero-shell">
        <header className="site-header">
          <a className="wordmark" href="#top" aria-label="LaughLoop home">
            <span aria-hidden="true">↻</span> LaughLoop
          </a>
          <span className="model-badge">Gemma 4</span>
        </header>

        <div className="hero-copy" id="top">
          <p className="eyebrow">A joke-writing copilot that reads the room</p>
          <h1>One premise. Three real directions. One room in mind.</h1>
          <p className="lede">
            Gemma writes three structurally different candidates, then a
            separate blinded panel estimates how each may fit the audience.
          </p>
        </div>

        <form className="premise-panel" onSubmit={handleSubmit}>
          <div className="audience-strip">
            <div>
              <span className="field-label">Tonight&apos;s room</span>
              <strong>NYC tech meetup</strong>
            </div>
            <p>Topic-savvy strangers · dry / clever · lightly edgy</p>
          </div>

          <label className="premise-label" htmlFor="premise">
            <span className="field-label">Your premise</span>
            <textarea
              id="premise"
              name="premise"
              value={premise}
              onChange={(event) => setPremise(event.target.value)}
              maxLength={800}
              minLength={3}
              rows={4}
              required
              aria-describedby="premise-help"
            />
          </label>
          <div className="form-footer">
            <p id="premise-help">
              An observation, topic, or rough setup. {premise.length}/800
            </p>
            <button className="primary-button" type="submit" disabled={isBusy}>
              {isGenerating
                ? "Writing three directions…"
                : isEvaluating
                  ? "Reading the room…"
                  : "Generate & rank"}
            </button>
          </div>
        </form>
      </section>

      <div className="results-shell" aria-live="polite" aria-busy={isBusy}>
        {isGenerating ? (
          <StatusNotice tone="info" title="Gemma is writing three directions">
            <p>
              Mechanisms must be unique and near-duplicates are rejected. Any
              existing result remains visible until the new set succeeds.
            </p>
          </StatusNotice>
        ) : null}

        {generationError ? (
          <StatusNotice tone="error" title="Generation stopped safely">
            <p>{generationError}</p>
          </StatusNotice>
        ) : null}

        {candidates.length === 3 ? (
          <section className="result-section" aria-labelledby="directions-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Step 1 · Writer call</p>
                <h2 id="directions-title">Three distinct directions</h2>
              </div>
              <p>Generated first and preserved if ranking fails.</p>
            </div>
            <div className="candidate-grid">
              {candidates.map((candidate, index) => (
                <CandidateCard
                  key={candidate.id}
                  candidate={candidate}
                  position={index + 1}
                />
              ))}
            </div>
          </section>
        ) : null}

        {isEvaluating ? (
          <StatusNotice tone="info" title="A separate panel is reading the room">
            <p>
              Public identities and writer rationales have been removed. The
              three jokes were assigned fresh opaque IDs and shuffled.
            </p>
          </StatusNotice>
        ) : null}

        {evaluationError ? (
          <StatusNotice tone="error" title="The candidates are safe; ranking failed">
            <p>{evaluationError}</p>
            <button
              className="secondary-button"
              type="button"
              onClick={retryEvaluation}
              disabled={isEvaluating}
            >
              Retry blinded ranking
            </button>
          </StatusNotice>
        ) : null}

        {evaluations.length === 3 ? (
          <section className="result-section" aria-labelledby="ranking-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Step 2 · Separate evaluator call</p>
                <h2 id="ranking-title">Estimated audience fit</h2>
              </div>
              <p>Deterministic app ranking from anonymous panel votes.</p>
            </div>
            <div className="ranking-list">
              {[...evaluations]
                .sort((left, right) => left.finalRank - right.finalRank)
                .map((evaluation) => {
                  const candidate = candidates.find(
                    ({ id }) => id === evaluation.candidateId,
                  );
                  return candidate ? (
                    <EvaluationCard
                      key={evaluation.candidateId}
                      evaluation={evaluation}
                      candidate={candidate}
                    />
                  ) : null;
                })}
            </div>
            <p className="transparency-note">
              These are Gemma-assisted fit estimates, not guarantees or an
              objective measure of funniness. Panel disagreement is part of the
              result; test material with real people and use your judgment.
            </p>
          </section>
        ) : null}

        {!isBusy && candidates.length === 0 && !generationError ? (
          <section className="empty-state">
            <span aria-hidden="true">↳</span>
            <p>
              Start with the example premise above or replace it with your own.
              Candidates will appear before the panel ranking.
            </p>
          </section>
        ) : null}
      </div>
    </main>
  );
}
