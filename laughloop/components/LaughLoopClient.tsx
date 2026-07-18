"use client";

import { useEffect, useRef, useState } from "react";

import { ProductStepper } from "@/components/ProductStepper";
import { SignatureSetup } from "@/components/SignatureSetup";
import type { StudyEvidenceStatus } from "@/components/StudyEvidenceCard";
import { WorkflowResults } from "@/components/WorkflowResults";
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
import { reviewedReplayOperation } from "@/lib/client/presentation";
import { PIPELINE_SETTINGS, PROMPT_VERSIONS } from "@/lib/pipeline-config";
import {
  postJson,
  responseSource,
  sameAudience,
  type BusyState,
  type RewriteState,
  type WorkspaceSnapshot,
} from "@/lib/client/workflow";
import {
  EvaluateResponseSchema,
  GenerateRequestSchema,
  GenerateResponseSchema,
  HumanFeedbackRecordSchema,
  RewriteResponseSchema,
  type AudienceProfile,
  type AudienceSelection,
  type HumanFeedbackRecord,
  type RequestMode,
  type RewriteOperation,
} from "@/lib/schemas";
import {
  canCompareRuns,
  replaceRun,
  shouldKeepComparison,
  winnerForRun,
  type AudienceRun,
  type RunPair,
  type RunSlot,
} from "@/lib/run";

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
  studyEvidence: StudyEvidenceStatus;
};

export function LaughLoopClient({
  model,
  initialMode,
  goldenCases,
  studyEvidence,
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
  const liveWorkspace = useRef<WorkspaceSnapshot | undefined>(undefined);

  const isBusy = Boolean(busy);
  const comparisonAudience = resolveAudience(comparisonSelection);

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

  function captureWorkspace(): WorkspaceSnapshot {
    return {
      premise,
      primarySelection,
      comparisonSelection,
      runs,
      generationErrors,
      comparisonOpen,
      selectedCandidates,
      rewriteTargetSlot,
      rewriteState,
    };
  }

  function restoreWorkspace(workspace: WorkspaceSnapshot) {
    setPremise(workspace.premise);
    setPrimarySelection(workspace.primarySelection);
    setComparisonSelection(workspace.comparisonSelection);
    setRuns(workspace.runs);
    setGenerationErrors(workspace.generationErrors);
    setComparisonOpen(workspace.comparisonOpen);
    setSelectedCandidates(workspace.selectedCandidates);
    setRewriteTargetSlot(workspace.rewriteTargetSlot);
    setRewriteState(workspace.rewriteState);
  }

  function clearWorkspace() {
    setRuns({});
    setGenerationErrors({});
    setComparisonOpen(false);
    setSelectedCandidates({});
    setRewriteTargetSlot("primary");
    setRewriteState(undefined);
  }

  function scrollToSection(id: string) {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const prefersReducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        document.getElementById(id)?.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          block: "start",
        });
      });
    });
  }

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
    options?: { forceFresh?: boolean; requestMode?: RequestMode },
  ) {
    const requestMode = options?.requestMode ?? mode;
    setBusy({ slot, stage: "evaluating" });
    setRun(slot, {
      ...run,
      status: "evaluating",
      evaluationError: undefined,
    });
    const key = evaluatorCacheKey(run);
    const mayReadCache = requestMode === "live" && !options?.forceFresh;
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
            mode: requestMode,
            candidates: run.candidates,
          },
          EvaluateResponseSchema,
        ));
      if (!cached && requestMode === "live") {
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
          [slot]: run.candidates.some(({ id }) => id === current[slot])
            ? current[slot]
            : winner.candidate.id,
        }));
        setRewriteTargetSlot(slot);
        if (slot === "comparison") setRewriteState(undefined);
      }
      return next;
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
      return undefined;
    } finally {
      setBusy(undefined);
    }
  }

  async function runGeneration(
    slot: RunSlot,
    selection: AudienceSelection,
    options?: {
      forceFresh?: boolean;
      requestMode?: RequestMode;
      premiseOverride?: string;
      primaryRun?: AudienceRun;
    },
  ) {
    const requestMode = options?.requestMode ?? mode;
    const audienceValid =
      selection.kind === "preset" ||
      (slot === "primary" ? primaryAudienceValid : comparisonAudienceValid);
    if (!audienceValid) {
      setGenerationErrors((current) => ({
        ...current,
        [slot]: "Complete the required custom-audience fields before generating.",
      }));
      return;
    }
    const comparisonPrimary = options?.primaryRun ?? runs.primary;
    const runPremise =
      options?.premiseOverride?.trim() ??
      (slot === "comparison" && comparisonPrimary
        ? comparisonPrimary.premise
        : premise.trim());
    const request = GenerateRequestSchema.safeParse({
      premise: runPremise,
      audience: selection,
      mode: requestMode,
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
      comparisonPrimary &&
      sameAudience(comparisonPrimary.audience, audience)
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
    const mayReadCache = requestMode === "live" && !options?.forceFresh;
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
      if (!cached && requestMode === "live") {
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
        setRuns((current) => ({
          primary: current.primary ?? options?.primaryRun,
          comparison: run,
        }));
      }
      setBusy(undefined);
      return await runEvaluation(slot, run, {
        forceFresh: options?.forceFresh,
        requestMode,
      });
    } catch (error) {
      setGenerationErrors((current) => ({
        ...current,
        [slot]:
          error instanceof Error
            ? error.message
            : "The jokes could not be generated.",
      }));
      setBusy(undefined);
      return undefined;
    }
  }

  async function runTwoRooms(options?: {
    requestMode?: RequestMode;
    premiseOverride?: string;
    primarySelection?: AudienceSelection;
    comparisonSelection?: AudienceSelection;
  }) {
    const requestMode = options?.requestMode ?? mode;
    const roomA = options?.primarySelection ?? primarySelection;
    const roomB = options?.comparisonSelection ?? comparisonSelection;
    if (sameAudience(resolveAudience(roomA), resolveAudience(roomB))) {
      setGenerationErrors((current) => ({
        ...current,
        comparison: "Choose two genuinely different rooms for the comparison.",
      }));
      return;
    }

    setComparisonOpen(true);
    setSelectedCandidates({});
    setRewriteTargetSlot("primary");
    setRewriteState(undefined);
    const primaryRun = await runGeneration("primary", roomA, {
      requestMode,
      premiseOverride: options?.premiseOverride,
    });
    if (!primaryRun) {
      setComparisonOpen(false);
      return;
    }

    const comparisonRun = await runGeneration("comparison", roomB, {
      requestMode,
      premiseOverride: primaryRun.premise,
      primaryRun,
    });
    if (comparisonRun) scrollToSection("comparison");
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
    scrollToSection("punch-up");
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
    if (
      mode === "demo" &&
      (evaluation.finalRank !== 1 ||
        input.operation !== reviewedReplayOperation(evaluation))
    ) {
      setRewriteState({
        slot: rewriteTargetSlot,
        candidateId: candidate.id,
        operation: input.operation,
        status: "error",
        error:
          "Reviewed replay can only apply the cached winner operation. Return to live mode for other punch-ups.",
      });
      return;
    }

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
      scrollToSection("rewrite");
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
    clearWorkspace();
  }

  async function runSignatureDemo(caseId = selectedDemoCaseId) {
    const goldenCase =
      goldenCases.find(({ id }) => id === caseId) ?? goldenCases[0];
    if (!goldenCase) return;
    if (mode === "live" && !liveWorkspace.current) {
      liveWorkspace.current = captureWorkspace();
    }

    const roomA = selectionForAudience(goldenCase.audiences[0].audience);
    const roomB = selectionForAudience(goldenCase.audiences[1].audience);
    setMode("demo");
    setSelectedDemoCaseId(goldenCase.id);
    setPremise(goldenCase.premise);
    setPrimarySelection(roomA);
    setComparisonSelection(roomB);
    clearWorkspace();
    await runTwoRooms({
      requestMode: "demo",
      premiseOverride: goldenCase.premise,
      primarySelection: roomA,
      comparisonSelection: roomB,
    });
  }

  function changeMode(nextMode: RequestMode) {
    if (nextMode === "demo") {
      void runSignatureDemo();
      return;
    }

    setMode("live");
    const savedWorkspace = liveWorkspace.current;
    liveWorkspace.current = undefined;
    if (savedWorkspace) {
      restoreWorkspace(savedWorkspace);
    } else {
      clearWorkspace();
    }
  }

  const primaryRun = runs.primary;
  const selectedRewriteCandidateId = selectedCandidates[rewriteTargetSlot];
  const hasVisibleRewrite = Boolean(
    rewriteState?.result &&
      rewriteState.candidateId === selectedRewriteCandidateId,
  );
  const currentStep = hasVisibleRewrite
    ? "feedback"
    : canCompareRuns(primaryRun, runs.comparison)
      ? "punch-up"
      : primaryRun?.status === "ready" &&
          !comparisonOpen &&
          selectedCandidates.primary
        ? "punch-up"
        : primaryRun?.status === "ready"
          ? "compare"
          : primaryRun
            ? "read-room"
            : "write";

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
      <SignatureSetup
        mode={mode}
        premise={premise}
        primarySelection={primarySelection}
        comparisonSelection={comparisonSelection}
        goldenCases={goldenCases}
        selectedDemoCaseId={selectedDemoCaseId}
        isBusy={isBusy}
        busySlot={busy?.slot}
        onModeChange={changeMode}
        onDemoCaseChange={loadDemoCase}
        onPremiseChange={setPremise}
        onPrimarySelectionChange={(selection) => {
          setPrimarySelection(selection);
          setGenerationErrors((current) => ({
            ...current,
            primary: undefined,
          }));
        }}
        onComparisonSelectionChange={(selection) => {
          setComparisonSelection(selection);
          setGenerationErrors((current) => ({
            ...current,
            comparison: undefined,
          }));
        }}
        onPrimaryValidityChange={setPrimaryAudienceValid}
        onComparisonValidityChange={setComparisonAudienceValid}
        onRoomAOnly={() =>
          void runGeneration("primary", primarySelection)
        }
        onCompare={() => void runTwoRooms()}
      />

      <ProductStepper current={currentStep} />

      <WorkflowResults
        mode={mode}
        runs={runs}
        comparisonOpen={comparisonOpen}
        comparisonAudienceName={comparisonAudience.name}
        generationErrors={generationErrors}
        selectedCandidates={selectedCandidates}
        rewriteTargetSlot={rewriteTargetSlot}
        rewriteState={rewriteState}
        busy={busy}
        storageNotice={storageNotice}
        participantId={participantId}
        savedFeedbackCount={feedbackRecords.length}
        studyEvidence={studyEvidence}
        onRetryPrimaryGeneration={() =>
          void runGeneration("primary", primarySelection)
        }
        onRunComparison={(run) => {
          setComparisonOpen(true);
          void runGeneration("comparison", comparisonSelection, {
            primaryRun: run,
          });
        }}
        onRetryComparisonGeneration={(run) =>
          void runGeneration("comparison", comparisonSelection, {
            primaryRun: run,
          })
        }
        onRetryEvaluation={(slot, run) =>
          void runEvaluation(slot, run)
        }
        onForceFresh={(slot, run, comparisonPrimary) =>
          void runGeneration(slot, run.selection, {
            forceFresh: true,
            primaryRun: comparisonPrimary,
          })
        }
        onSelectCandidate={selectCandidate}
        onRewrite={(input) => void requestRewrite(input)}
        onEditRewrite={(value) =>
          setRewriteState((current) =>
            current ? { ...current, editedText: value } : current,
          )
        }
        onSaveFeedback={saveFeedback}
        onExportFeedback={() => downloadFeedbackJson(feedbackRecords)}
        onClearFeedback={clearSavedFeedback}
      />
    </main>
  );
}
