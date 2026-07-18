"use client";

import { type FormEvent, useEffect, useState } from "react";
import type { ZodType } from "zod";

import { AudienceSelector } from "@/components/AudienceSelector";
import { ComparisonView } from "@/components/ComparisonView";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { FeedbackForm } from "@/components/FeedbackForm";
import { PunchUpControls } from "@/components/PunchUpControls";
import { RewriteComparison } from "@/components/RewriteComparison";
import { RunResult } from "@/components/RunResult";
import { StatusNotice } from "@/components/StatusNotice";
import {
  EXAMPLE_PREMISE,
  resolveAudience,
  selectionForAudience,
} from "@/lib/audience";
import { downloadFeedbackJson } from "@/lib/client/export-feedback";
import {
  clearFeedback,
  createAnonymousParticipantId,
  getOrCreateParticipantId,
  loadFeedback,
  saveFeedbackRecord,
} from "@/lib/client/feedback-store";
import {
  buildSessionCacheKey,
  readSessionCache,
  writeSessionCache,
} from "@/lib/client/session-cache";
import { PIPELINE_SETTINGS, PROMPT_VERSIONS } from "@/lib/pipeline-config";
import {
  EvaluateResponseSchema,
  GenerateRequestSchema,
  GenerateResponseSchema,
  HumanFeedbackRecordSchema,
  RewriteResponseSchema,
  type AudienceProfile,
  type AudienceSelection,
  type EvaluateResponse,
  type GenerateResponse,
  type HumanFeedbackRecord,
  type RequestMode,
  type RewriteOperation,
  type RewriteResult,
} from "@/lib/schemas";
import {
  canCompareRuns,
  replaceRun,
  shouldKeepComparison,
  winnerForRun,
  type AudienceRun,
  type RunPair,
  type RunSlot,
  type RunSource,
} from "@/lib/run";

// One initial model response plus the single allowed structured-output repair.
const REQUEST_TIMEOUT_MS = 98_000;

export type GoldenCaseCatalogItem = {
  id: string;
  premise: string;
  reviewStatus: "draft" | "approved";
  audiences: Array<{ audience: AudienceProfile }>;
};

type LaughLoopClientProps = {
  model: string;
  initialMode: RequestMode;
  goldenCases: GoldenCaseCatalogItem[];
};

type BusyState = { slot: RunSlot; stage: "generating" | "evaluating" | "rewriting" };

type RewriteState = {
  slot: RunSlot;
  candidateId: string;
  operation: RewriteOperation;
  status: "loading" | "ready" | "error";
  result?: RewriteResult;
  editedText?: string;
  source?: RunSource;
  error?: string;
};

class RequestError extends Error {}

async function postJson<T>(
  path: string,
  body: unknown,
  schema: ZodType<T>,
) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const message =
        payload &&
        typeof payload === "object" &&
        "error" in payload &&
        payload.error &&
        typeof payload.error === "object" &&
        "message" in payload.error &&
        typeof payload.error.message === "string"
          ? payload.error.message
          : "The request could not be completed.";
      throw new RequestError(message);
    }

    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      throw new RequestError(
        "The server returned an invalid response. Your existing work is still here.",
      );
    }
    return parsed.data;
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

function responseSource(
  source: GenerateResponse["source"] | EvaluateResponse["source"],
  fromCache: boolean,
): RunSource {
  return fromCache
    ? "session_cache"
    : source === "golden_demo"
      ? "golden_demo"
      : "live";
}

function sameAudience(left: AudienceProfile, right: AudienceProfile) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function LaughLoopClient({
  model,
  initialMode,
  goldenCases,
}: LaughLoopClientProps) {
  const usableInitialMode =
    initialMode === "demo" && goldenCases.length === 0 ? "live" : initialMode;
  const [mode, setMode] = useState<RequestMode>(usableInitialMode);
  const [premise, setPremise] = useState(EXAMPLE_PREMISE);
  const [primarySelection, setPrimarySelection] = useState<AudienceSelection>({
    kind: "preset",
    presetId: "nyc-tech-meetup",
  });
  const [comparisonSelection, setComparisonSelection] =
    useState<AudienceSelection>({
      kind: "preset",
      presetId: "family-dinner",
    });
  const [runs, setRuns] = useState<RunPair>({});
  const [busy, setBusy] = useState<BusyState>();
  const [generationErrors, setGenerationErrors] = useState<
    Partial<Record<RunSlot, string>>
  >({});
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [primaryAudienceValid, setPrimaryAudienceValid] = useState(true);
  const [comparisonAudienceValid, setComparisonAudienceValid] = useState(true);
  const [selectedCandidates, setSelectedCandidates] = useState<
    Partial<Record<RunSlot, string>>
  >({});
  const [rewriteTargetSlot, setRewriteTargetSlot] =
    useState<RunSlot>("primary");
  const [rewriteState, setRewriteState] = useState<RewriteState>();
  const [feedbackRecords, setFeedbackRecords] = useState<
    HumanFeedbackRecord[]
  >([]);
  const [participantId, setParticipantId] = useState("");
  const [storageNotice, setStorageNotice] = useState("");
  const [selectedDemoCaseId, setSelectedDemoCaseId] = useState(
    goldenCases[0]?.id ?? "",
  );

  const isBusy = Boolean(busy);
  const activeSelection = primarySelection;
  const activeAudience = resolveAudience(activeSelection);

  useEffect(() => {
    try {
      setFeedbackRecords(loadFeedback(window.localStorage));
      setParticipantId(getOrCreateParticipantId(window.localStorage));
    } catch {
      setParticipantId(createAnonymousParticipantId());
      setStorageNotice(
        "Browser storage is unavailable. You can still write and export an in-memory reaction.",
      );
    }
  }, []);

  function setRun(slot: RunSlot, run: AudienceRun | undefined) {
    setRuns((current) => replaceRun(current, slot, run));
  }

  function writerCacheKey(runPremise: string, audience: AudienceProfile) {
    return buildSessionCacheKey({
      operation: "writer",
      model,
      promptVersion: PROMPT_VERSIONS.writer,
      payload: { premise: runPremise, audience },
      settings: PIPELINE_SETTINGS.writer,
    });
  }

  function evaluatorCacheKey(run: AudienceRun) {
    return buildSessionCacheKey({
      operation: "evaluator",
      model,
      promptVersion: PROMPT_VERSIONS.evaluator,
      payload: {
        premise: run.premise,
        audience: run.audience,
        candidates: run.candidates,
      },
      settings: PIPELINE_SETTINGS.evaluator,
    });
  }

  async function runEvaluation(
    slot: RunSlot,
    run: AudienceRun,
    options?: { forceFresh?: boolean },
  ) {
    setBusy({ slot, stage: "evaluating" });
    setRun(slot, {
      ...run,
      status: "evaluating",
      evaluationError: undefined,
    });
    const key = evaluatorCacheKey(run);
    const mayReadCache = mode === "live" && !options?.forceFresh;
    const cached = mayReadCache
      ? readSessionCache(window.sessionStorage, key, EvaluateResponseSchema)
      : undefined;

    try {
      const response =
        cached ??
        (await postJson(
          "/api/evaluate",
          {
            premise: run.premise,
            audience: run.selection,
            mode,
            candidates: run.candidates,
          },
          EvaluateResponseSchema,
        ));
      if (!cached && mode === "live") {
        writeSessionCache(window.sessionStorage, key, response);
      }
      const next: AudienceRun = {
        ...run,
        model: response.model,
        source:
          cached || run.source === "session_cache"
            ? "session_cache"
            : responseSource(response.source, false),
        status: "ready",
        evaluations: response.evaluations,
        evaluationError: undefined,
      };
      setRun(slot, next);
      const winner = winnerForRun(next);
      if (winner) {
        setSelectedCandidates((current) => ({
          ...current,
          [slot]: current[slot] ?? winner.candidate.id,
        }));
        if (slot === "primary") setRewriteTargetSlot("primary");
      }
    } catch (error) {
      setRun(slot, {
        ...run,
        status: "evaluation_error",
        evaluations: [],
        evaluationError:
          error instanceof Error
            ? error.message
            : "The blinded ranking could not be completed.",
      });
    } finally {
      setBusy(undefined);
    }
  }

  async function runGeneration(
    slot: RunSlot,
    selection: AudienceSelection,
    options?: { forceFresh?: boolean },
  ) {
    const audienceValid =
      slot === "primary" ? primaryAudienceValid : comparisonAudienceValid;
    if (!audienceValid) {
      setGenerationErrors((current) => ({
        ...current,
        [slot]: "Complete the required custom-audience fields before generating.",
      }));
      return;
    }
    const runPremise =
      slot === "comparison" && runs.primary
        ? runs.primary.premise
        : premise.trim();
    const request = GenerateRequestSchema.safeParse({
      premise: runPremise,
      audience: selection,
      mode,
    });
    if (!request.success) {
      setGenerationErrors((current) => ({
        ...current,
        [slot]: request.error.issues[0]?.message ?? "Check the premise and audience.",
      }));
      return;
    }

    const audience = resolveAudience(selection);
    if (
      slot === "comparison" &&
      runs.primary &&
      sameAudience(runs.primary.audience, audience)
    ) {
      setGenerationErrors((current) => ({
        ...current,
        comparison:
          "Choose a genuinely different room, or force a fresh run from Room A for reproducibility.",
      }));
      return;
    }

    setBusy({ slot, stage: "generating" });
    setGenerationErrors((current) => ({ ...current, [slot]: undefined }));
    const key = writerCacheKey(runPremise, audience);
    const mayReadCache = mode === "live" && !options?.forceFresh;
    const cached = mayReadCache
      ? readSessionCache(window.sessionStorage, key, GenerateResponseSchema)
      : undefined;

    try {
      const response =
        cached ??
        (await postJson(
          "/api/generate",
          request.data,
          GenerateResponseSchema,
        ));
      if (!cached && mode === "live") {
        writeSessionCache(window.sessionStorage, key, response);
      }
      const run: AudienceRun = {
        runId: crypto.randomUUID(),
        premise: runPremise,
        audience,
        selection,
        source: responseSource(response.source, Boolean(cached)),
        model: response.model,
        status: "evaluating",
        candidates: response.candidates,
        evaluations: [],
      };
      if (slot === "primary") {
        const invalidatesComparison = !shouldKeepComparison(
          run,
          runs.comparison,
        );
        setRuns((current) => ({
          primary: run,
          comparison: invalidatesComparison ? undefined : current.comparison,
        }));
        if (invalidatesComparison) {
          setComparisonOpen(false);
          setSelectedCandidates((current) => ({
            ...current,
            comparison: undefined,
          }));
          if (rewriteTargetSlot === "comparison") {
            setRewriteTargetSlot("primary");
            setRewriteState(undefined);
          }
        }
      } else {
        setRun(slot, run);
      }
      setBusy(undefined);
      await runEvaluation(slot, run, options);
    } catch (error) {
      setGenerationErrors((current) => ({
        ...current,
        [slot]:
          error instanceof Error
            ? error.message
            : "The jokes could not be generated.",
      }));
      setBusy(undefined);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runGeneration("primary", primarySelection);
  }

  function selectCandidate(slot: RunSlot, candidateId: string) {
    setSelectedCandidates((current) => ({ ...current, [slot]: candidateId }));
    setRewriteTargetSlot(slot);
    if (
      rewriteState &&
      (rewriteState.slot !== slot || rewriteState.candidateId !== candidateId)
    ) {
      setRewriteState(undefined);
    }
  }

  async function requestRewrite(input: {
    operation: RewriteOperation;
    preserveLines: string[];
    maxWords: number;
  }) {
    const run = runs[rewriteTargetSlot];
    const candidateId = selectedCandidates[rewriteTargetSlot];
    const candidate = run?.candidates.find(({ id }) => id === candidateId);
    const evaluation = run?.evaluations.find(
      ({ candidateId: id }) => id === candidateId,
    );
    if (!run || !candidate || !evaluation) return;

    const key = buildSessionCacheKey({
      operation: "rewriter",
      model,
      promptVersion: PROMPT_VERSIONS.rewriter,
      payload: {
        premise: run.premise,
        audience: run.audience,
        candidate,
        evaluation,
        operation: input.operation,
        preserveLines: input.preserveLines,
        maxWords: input.maxWords,
      },
      settings: PIPELINE_SETTINGS.rewriter,
    });
    const cached =
      mode === "live"
        ? readSessionCache(window.sessionStorage, key, RewriteResponseSchema)
        : undefined;
    const keepsPrevious =
      rewriteState?.slot === rewriteTargetSlot &&
      rewriteState.candidateId === candidate.id;
    setRewriteState({
      slot: rewriteTargetSlot,
      candidateId: candidate.id,
      operation: input.operation,
      status: "loading",
      result: keepsPrevious ? rewriteState?.result : undefined,
      editedText: keepsPrevious ? rewriteState?.editedText : undefined,
      source: keepsPrevious ? rewriteState?.source : undefined,
    });
    setBusy({ slot: rewriteTargetSlot, stage: "rewriting" });

    try {
      const response =
        cached ??
        (await postJson(
          "/api/rewrite",
          {
            premise: run.premise,
            audience: run.selection,
            mode,
            candidate,
            evaluation,
            operation: input.operation,
            preserveLines: input.preserveLines,
            maxWords: input.maxWords,
          },
          RewriteResponseSchema,
        ));
      if (!cached && mode === "live") {
        writeSessionCache(window.sessionStorage, key, response);
      }
      setRewriteState({
        slot: rewriteTargetSlot,
        candidateId: candidate.id,
        operation: input.operation,
        status: "ready",
        result: response.rewrite,
        editedText: response.rewrite.rewrittenText,
        source: cached
          ? "session_cache"
          : response.source === "golden_demo"
            ? "golden_demo"
            : "live",
      });
    } catch (error) {
      setRewriteState((current) => ({
        slot: rewriteTargetSlot,
        candidateId: candidate.id,
        operation: input.operation,
        status: "error",
        result: current?.result,
        editedText: current?.editedText,
        source: current?.source,
        error:
          error instanceof Error
            ? error.message
            : "The rewrite could not be completed.",
      }));
    } finally {
      setBusy(undefined);
    }
  }

  function loadDemoCase(caseId: string) {
    const goldenCase = goldenCases.find(({ id }) => id === caseId);
    if (!goldenCase) return;
    setSelectedDemoCaseId(caseId);
    setPremise(goldenCase.premise);
    setPrimarySelection(
      selectionForAudience(goldenCase.audiences[0].audience),
    );
    setComparisonSelection(
      selectionForAudience(goldenCase.audiences[1].audience),
    );
    setComparisonOpen(false);
  }

  function changeMode(nextMode: RequestMode) {
    setMode(nextMode);
    if (nextMode === "demo") {
      const first = goldenCases[0];
      if (first) loadDemoCase(first.id);
    }
  }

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
  const primaryRun = runs.primary;
  const comparisonRun = runs.comparison;
  const comparableRuns =
    primaryRun &&
    comparisonRun &&
    canCompareRuns(primaryRun, comparisonRun)
      ? { primary: primaryRun, comparison: comparisonRun }
      : undefined;

  function saveFeedback(record: HumanFeedbackRecord) {
    const parsed = HumanFeedbackRecordSchema.safeParse(record);
    if (!parsed.success) {
      return { ok: false, message: "The feedback form is incomplete." };
    }
    try {
      const saved = saveFeedbackRecord(
        window.localStorage,
        feedbackRecords,
        parsed.data,
      );
      setFeedbackRecords(saved.records);
      return { ok: true, duplicate: saved.duplicate };
    } catch {
      downloadFeedbackJson([parsed.data]);
      return {
        ok: false,
        message:
          "Browser storage failed, so LaughLoop downloaded this one valid record instead.",
      };
    }
  }

  function clearSavedFeedback() {
    if (!window.confirm("Clear all locally saved LaughLoop feedback?")) return;
    try {
      clearFeedback(window.localStorage);
      setFeedbackRecords([]);
      setStorageNotice("");
    } catch {
      setStorageNotice("Browser storage could not be cleared.");
    }
  }

  return (
    <main>
      <section className="hero-shell">
        <header className="site-header">
          <a className="wordmark" href="#top" aria-label="LaughLoop home">
            <span aria-hidden="true">↻</span> LaughLoop
          </a>
          <div className="header-actions">
            <a className="header-link" href="/study">Human study</a>
            <span className="model-badge">Gemma 4 · 3 calls</span>
          </div>
        </header>

        <div className="hero-copy" id="top">
          <p className="eyebrow">A joke-writing copilot that learns the room</p>
          <h1>One premise. Different rooms. Human final cut.</h1>
          <p className="lede">
            Gemma writes three structural directions, a separate blinded panel
            estimates room fit, and one targeted rewrite stays under your control.
          </p>
        </div>

        <DemoModeBanner
          mode={mode}
          approvedCaseCount={goldenCases.length}
          onModeChange={changeMode}
        />

        {mode === "demo" ? (
          <label className="demo-case-picker" htmlFor="demo-case">
            <span className="field-label">Reviewed offline scenario</span>
            <select
              id="demo-case"
              value={selectedDemoCaseId}
              onChange={(event) => loadDemoCase(event.target.value)}
            >
              {goldenCases.map((goldenCase) => (
                <option key={goldenCase.id} value={goldenCase.id}>
                  {goldenCase.premise}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <form className="premise-panel" onSubmit={handleSubmit}>
          <div className="audience-strip">
            <div>
              <span className="field-label">Room A</span>
              <strong>{activeAudience.name}</strong>
            </div>
            <p>
              {activeAudience.relationship} · {activeAudience.tonePreferences.join(" / ")} · {activeAudience.edgeTolerance} edge
            </p>
          </div>

          <div className="form-body">
            <AudienceSelector
              idPrefix="primary"
              selection={primarySelection}
              onChange={(selection) => {
                setPrimarySelection(selection);
                setGenerationErrors((current) => ({
                  ...current,
                  primary: undefined,
                }));
              }}
              onValidityChange={setPrimaryAudienceValid}
              disabled={isBusy || mode === "demo"}
            />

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
                readOnly={mode === "demo"}
                aria-describedby="premise-help"
              />
            </label>
          </div>
          <div className="form-footer">
            <p id="premise-help">
              {mode === "demo"
                ? "Exact reviewed input; no model API will be called."
                : `An observation, topic, or rough setup. ${premise.length}/800`}
            </p>
            <button className="primary-button" type="submit" disabled={isBusy}>
              {busy?.slot === "primary" && busy.stage === "generating"
                ? "Writing three directions…"
                : busy?.slot === "primary" && busy.stage === "evaluating"
                  ? "Reading Room A…"
                  : "Generate & rank Room A"}
            </button>
          </div>
        </form>
      </section>

      <div className="results-shell" aria-live="polite" aria-busy={isBusy}>
        {storageNotice ? (
          <StatusNotice tone="error" title="Local storage notice">
            <p>{storageNotice}</p>
          </StatusNotice>
        ) : null}

        {busy?.stage === "generating" ? (
          <StatusNotice tone="info" title={`Gemma is writing ${busy.slot === "primary" ? "Room A" : "Room B"}`}>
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
              onClick={() => void runGeneration("primary", primarySelection)}
            >
              Retry generation
            </button>
          </StatusNotice>
        ) : null}

        {runs.primary ? (
          <RunResult
            run={runs.primary}
            label="Room A"
            selectedCandidateId={selectedCandidates.primary}
            onSelectCandidate={(candidateId) =>
              selectCandidate("primary", candidateId)
            }
            onRetryEvaluation={() =>
              runs.primary && void runEvaluation("primary", runs.primary)
            }
            onForceFresh={() =>
              void runGeneration("primary", runs.primary!.selection, {
                forceFresh: true,
              })
            }
            busy={isBusy}
          />
        ) : null}

        {runs.primary?.status === "ready" && !comparisonOpen ? (
          <div className="compare-entry">
            <div>
              <p className="eyebrow">Make the thesis visible</p>
              <h2>Keep this premise. Change only the room.</h2>
            </div>
            <button
              className="primary-button"
              type="button"
              onClick={() => setComparisonOpen(true)}
            >
              Compare another room
            </button>
          </div>
        ) : null}

        {comparisonOpen && runs.primary ? (
          <section className="comparison-setup" aria-labelledby="room-b-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Room B</p>
                <h2 id="room-b-title">Same premise, new context</h2>
              </div>
              <p>The premise is locked to Room A for a fair comparison.</p>
            </div>
            <blockquote>{runs.primary.premise}</blockquote>
            <AudienceSelector
              idPrefix="comparison"
              selection={comparisonSelection}
              onChange={(selection) => {
                setComparisonSelection(selection);
                setGenerationErrors((current) => ({
                  ...current,
                  comparison: undefined,
                }));
              }}
              onValidityChange={setComparisonAudienceValid}
              disabled={isBusy || mode === "demo"}
            />
            {generationErrors.comparison ? (
              <div className="inline-error" role="alert">
                {generationErrors.comparison}
              </div>
            ) : null}
            <div className="comparison-actions">
              <button
                className="primary-button"
                type="button"
                disabled={isBusy}
                onClick={() =>
                  void runGeneration("comparison", comparisonSelection)
                }
              >
                {busy?.slot === "comparison" && busy.stage === "generating"
                  ? "Writing Room B…"
                  : busy?.slot === "comparison" && busy.stage === "evaluating"
                    ? "Reading Room B…"
                    : "Generate & rank Room B"}
              </button>
              <button
                className="text-button"
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setComparisonOpen(false);
                  setRun("comparison", undefined);
                }}
              >
                Cancel comparison
              </button>
            </div>
          </section>
        ) : null}

        {runs.comparison ? (
          <RunResult
            run={runs.comparison}
            label="Room B"
            selectedCandidateId={selectedCandidates.comparison}
            onSelectCandidate={(candidateId) =>
              selectCandidate("comparison", candidateId)
            }
            onRetryEvaluation={() =>
              runs.comparison &&
              void runEvaluation("comparison", runs.comparison)
            }
            onForceFresh={() =>
              void runGeneration("comparison", runs.comparison!.selection, {
                forceFresh: true,
              })
            }
            busy={isBusy}
          />
        ) : null}

        {comparableRuns ? (
          <ComparisonView
            primary={comparableRuns.primary}
            comparison={comparableRuns.comparison}
          />
        ) : null}

        {rewriteRun?.status === "ready" &&
        rewriteCandidate &&
        rewriteEvaluation ? (
          <PunchUpControls
            audienceName={rewriteRun.audience.name}
            candidate={rewriteCandidate}
            evaluation={rewriteEvaluation}
            busy={busy?.stage === "rewriting"}
            error={rewriteState?.status === "error" ? rewriteState.error : undefined}
            onRewrite={(input) => void requestRewrite(input)}
          />
        ) : null}

        {visibleRewrite?.result && rewriteCandidate ? (
          <RewriteComparison
            original={rewriteCandidate}
            rewrite={visibleRewrite.result}
            editedText={visibleRewrite.editedText ?? visibleRewrite.result.rewrittenText}
            source={visibleRewrite.source ?? "live"}
            onEdit={(value) =>
              setRewriteState((current) =>
                current ? { ...current, editedText: value } : current,
              )
            }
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
            savedCount={feedbackRecords.length}
            onSave={saveFeedback}
            onExport={() => downloadFeedbackJson(feedbackRecords)}
            onClear={clearSavedFeedback}
          />
        ) : null}

        {!runs.primary && !isBusy && !generationErrors.primary ? (
          <section className="empty-state">
            <span aria-hidden="true">↳</span>
            <p>
              Choose a room and generate. LaughLoop will preserve the premise when
              you compare Room B.
            </p>
          </section>
        ) : null}
      </div>
    </main>
  );
}
