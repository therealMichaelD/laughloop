"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { PairwiseTrial, type TrialDraft } from "@/components/study/PairwiseTrial";
import { StudyComplete } from "@/components/study/StudyComplete";
import { StudyIntro } from "@/components/study/StudyIntro";
import { StudyProgress } from "@/components/study/StudyProgress";
import { StudyReview } from "@/components/study/StudyReview";
import { buildStudyResponseExport, studyExportFilename } from "@/lib/study/export";
import {
  StudyAssignmentSchema,
  StudySessionSchema,
  type PairwiseResponse,
  type StudySession,
} from "@/lib/study/schemas";
import {
  clearStudySession,
  createAnonymousParticipantId,
  loadOrCreateParticipantId,
  loadStudySession,
  saveStudySession,
} from "@/lib/study/storage";

type Screen = "intro" | "trial" | "review" | "complete";

const EMPTY_DRAFT: TrialDraft = { optionalComment: "" };

function completeDraft(draft: TrialDraft) {
  return Boolean(
    draft.preference &&
      draft.leftFitRating &&
      draft.rightFitRating &&
      draft.originalityChoice,
  );
}

function downloadJson(value: unknown, filename: string) {
  const blob = new Blob([`${JSON.stringify(value, null, 2)}\n`], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function StudyClient({
  studyVersion,
  title,
  preview,
}: {
  studyVersion: string;
  title: string;
  preview: boolean;
}) {
  const [screen, setScreen] = useState<Screen>("intro");
  const [participantId, setParticipantId] = useState("");
  const [session, setSession] = useState<StudySession | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const [ready, setReady] = useState(false);
  const advancingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      let nextParticipantId: string;
      try {
        nextParticipantId = loadOrCreateParticipantId(
          window.localStorage,
          studyVersion,
        );
      } catch {
        nextParticipantId = createAnonymousParticipantId();
        setStorageWarning(
          "Browser storage is unavailable. You can still complete and export this session, but refreshing will lose progress.",
        );
      }
      setParticipantId(nextParticipantId);

      try {
        const restored = loadStudySession(window.localStorage, studyVersion);
        if (restored && restored.anonymousParticipantId === nextParticipantId) {
          setSession(restored);
          const firstMissing = restored.assignment.trials.findIndex(
            (trial) =>
              !restored.responses.some(({ trialId }) => trialId === trial.trialId),
          );
          setCurrentIndex(firstMissing === -1 ? 0 : firstMissing);
          setScreen(firstMissing === -1 ? "review" : "trial");
        }
      } catch {
        setStorageWarning(
          "Saved study progress could not be restored. A new in-memory session can still be exported.",
        );
      } finally {
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [studyVersion]);

  const persist = useCallback((nextSession: StudySession) => {
    const parsed = StudySessionSchema.parse(nextSession);
    setSession(parsed);
    try {
      saveStudySession(window.localStorage, parsed);
    } catch {
      setStorageWarning(
        "Progress is currently held in memory only. Export before refreshing this page.",
      );
    }
    return parsed;
  }, []);

  const startStudy = async () => {
    setStarting(true);
    setError("");
    try {
      const response = await fetch("/api/study/assignment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          anonymousParticipantId: participantId,
          studyVersion,
          preview,
        }),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof body === "object" && body && "error" in body
            ? String(body.error)
            : "The assignment could not be prepared.";
        throw new Error(message);
      }
      const assignment = StudyAssignmentSchema.parse(body);
      persist({
        schemaVersion: 1,
        studyVersion,
        assignmentVersion: assignment.assignmentVersion,
        anonymousParticipantId: participantId,
        isSyntheticPreview: assignment.isSyntheticPreview,
        startedAt: new Date().toISOString(),
        assignment,
        drafts: {},
        responses: [],
      });
      setCurrentIndex(0);
      setScreen("trial");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The assignment could not be prepared.",
      );
    } finally {
      setStarting(false);
    }
  };

  const currentTrial = session?.assignment.trials[currentIndex];
  const currentDraft = currentTrial
    ? (session?.drafts[currentTrial.trialId] ?? EMPTY_DRAFT)
    : EMPTY_DRAFT;

  const updateDraft = (draft: TrialDraft) => {
    if (!session || !currentTrial) return;
    setError("");
    persist({
      ...session,
      drafts: { ...session.drafts, [currentTrial.trialId]: draft },
    });
  };

  const saveAndContinue = () => {
    if (advancingRef.current) return;
    advancingRef.current = true;
    if (!session || !currentTrial) {
      advancingRef.current = false;
      return;
    }
    if (!completeDraft(currentDraft)) {
      setError(
        "Choose the better-fitting joke, rate both jokes, and answer the originality question before continuing.",
      );
      advancingRef.current = false;
      return;
    }
    const previous = session.responses.find(
      ({ trialId }) => trialId === currentTrial.trialId,
    );
    const response: PairwiseResponse = {
      responseId: previous?.responseId ?? crypto.randomUUID(),
      trialId: currentTrial.trialId,
      shownLeftCandidateId: currentTrial.candidates[0].candidateId,
      shownRightCandidateId: currentTrial.candidates[1].candidateId,
      preference: currentDraft.preference!,
      leftFitRating: currentDraft.leftFitRating!,
      rightFitRating: currentDraft.rightFitRating!,
      originalityChoice: currentDraft.originalityChoice!,
      optionalComment: currentDraft.optionalComment.trim() || undefined,
      answeredAt: new Date().toISOString(),
    };
    const responses = session.responses.filter(
      ({ trialId }) => trialId !== currentTrial.trialId,
    );
    persist({ ...session, responses: [...responses, response] });
    setError("");
    if (currentIndex === session.assignment.trials.length - 1) {
      setScreen("review");
    } else {
      setCurrentIndex((index) => index + 1);
    }
    queueMicrotask(() => {
      advancingRef.current = false;
    });
  };

  const answeredTrialIds = useMemo(
    () => new Set(session?.responses.map(({ trialId }) => trialId) ?? []),
    [session?.responses],
  );

  const exportResponses = () => {
    if (!session) return;
    setExportError("");
    try {
      const exported = buildStudyResponseExport(session);
      downloadJson(exported, studyExportFilename(exported));
    } catch {
      setExportError(
        "The export could not be created. Your answers remain in this browser; try again or keep this tab open.",
      );
    }
  };

  const resetStudy = () => {
    if (!window.confirm("Reset all answers for this study in this browser?")) return;
    try {
      clearStudySession(window.localStorage);
    } catch {
      // In-memory state is still cleared below.
    }
    setSession(null);
    setCurrentIndex(0);
    setError("");
    setScreen("intro");
  };

  if (!ready) {
    return <p className="study-loading" role="status">Loading the anonymous study…</p>;
  }

  return (
    <div className="study-content">
      {storageWarning ? (
        <p className="study-warning study-global-warning" role="status">
          {storageWarning}
        </p>
      ) : null}

      {screen === "intro" ? (
        <StudyIntro
          title={title}
          preview={preview}
          storageWarning={storageWarning}
          error={error}
          onStart={startStudy}
          starting={starting}
        />
      ) : null}

      {screen === "trial" && session && currentTrial ? (
        <>
          {session.isSyntheticPreview ? (
            <div className="synthetic-watermark">
              Synthetic preview — interface verification only
            </div>
          ) : null}
          <StudyProgress
            current={currentIndex + 1}
            total={session.assignment.trials.length}
          />
          <PairwiseTrial
            key={currentTrial.trialId}
            trial={currentTrial}
            draft={currentDraft}
            error={error}
            onChange={updateDraft}
          />
          <nav className="study-navigation" aria-label="Study comparison navigation">
            <button
              className="secondary-button"
              type="button"
              disabled={currentIndex === 0}
              onClick={() => {
                setError("");
                setCurrentIndex((index) => Math.max(0, index - 1));
              }}
            >
              Back
            </button>
            {!completeDraft(currentDraft) ? (
              <span className="study-next-hint">
                Complete all required choices to continue.
              </span>
            ) : null}
            <button
              className="primary-button"
              type="button"
              onClick={saveAndContinue}
              disabled={!completeDraft(currentDraft)}
            >
              {currentIndex === session.assignment.trials.length - 1
                ? "Review answers"
                : "Save and continue"}
            </button>
          </nav>
        </>
      ) : null}

      {screen === "review" && session ? (
        <StudyReview
          assignment={session.assignment}
          answeredTrialIds={answeredTrialIds}
          onEdit={(index) => {
            setCurrentIndex(index);
            setScreen("trial");
          }}
          onComplete={() => setScreen("complete")}
        />
      ) : null}

      {screen === "complete" && session ? (
        <StudyComplete
          participantId={session.anonymousParticipantId}
          completedCount={session.responses.length}
          preview={session.isSyntheticPreview}
          exportError={exportError}
          onExport={exportResponses}
          onReset={resetStudy}
        />
      ) : null}
    </div>
  );
}
