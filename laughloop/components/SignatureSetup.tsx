"use client";

import { type FormEvent } from "react";

import { AudienceSelector } from "@/components/AudienceSelector";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { resolveAudience } from "@/lib/audience";
import type {
  AudienceSelection,
  RequestMode,
} from "@/lib/schemas";
import type { RunSlot } from "@/lib/run";

type SignatureSetupProps = {
  mode: RequestMode;
  premise: string;
  primarySelection: AudienceSelection;
  comparisonSelection: AudienceSelection;
  goldenCases: Array<{ id: string; premise: string }>;
  selectedDemoCaseId: string;
  isBusy: boolean;
  busySlot?: RunSlot;
  onModeChange: (mode: RequestMode) => void;
  onDemoCaseChange: (caseId: string) => void;
  onPremiseChange: (premise: string) => void;
  onPrimarySelectionChange: (selection: AudienceSelection) => void;
  onComparisonSelectionChange: (selection: AudienceSelection) => void;
  onPrimaryValidityChange: (valid: boolean) => void;
  onComparisonValidityChange: (valid: boolean) => void;
  onRoomAOnly: () => void;
  onCompare: () => void;
};

export function SignatureSetup({
  mode,
  premise,
  primarySelection,
  comparisonSelection,
  goldenCases,
  selectedDemoCaseId,
  isBusy,
  busySlot,
  onModeChange,
  onDemoCaseChange,
  onPremiseChange,
  onPrimarySelectionChange,
  onComparisonSelectionChange,
  onPrimaryValidityChange,
  onComparisonValidityChange,
  onRoomAOnly,
  onCompare,
}: SignatureSetupProps) {
  const primaryAudience = resolveAudience(primarySelection);
  const comparisonAudience = resolveAudience(comparisonSelection);

  function submitComparison(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onCompare();
  }

  return (
    <section className="hero-shell">
      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="LaughLoop home">
          <span aria-hidden="true">↻</span> LaughLoop
        </a>
        <div className="header-actions">
          <a className="header-link" href="/study">
            Human study
          </a>
          <span className="model-badge">Gemma 4 · 3-stage pipeline</span>
        </div>
      </header>

      <div className="hero-copy" id="top">
        <p className="eyebrow">A joke-writing copilot that learns the room</p>
        <h1>Watch the winning joke change with the room.</h1>
        <p className="lede">
          Hold one premise constant. Gemma writes and blindly evaluates distinct
          directions for two audiences, then you make the final cut.
        </p>
      </div>

      <DemoModeBanner
        mode={mode}
        approvedCaseCount={goldenCases.length}
        busy={isBusy}
        onModeChange={onModeChange}
      />

      {mode === "demo" ? (
        <label className="demo-case-picker" htmlFor="demo-case">
          <span className="field-label">Reviewed offline scenario</span>
          <select
            id="demo-case"
            value={selectedDemoCaseId}
            disabled={isBusy}
            onChange={(event) => onDemoCaseChange(event.target.value)}
          >
            {goldenCases.map((goldenCase) => (
              <option key={goldenCase.id} value={goldenCase.id}>
                {goldenCase.premise}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <form className="premise-panel" onSubmit={submitComparison}>
        <div className="audience-strip">
          <div>
            <span className="field-label">Signature comparison</span>
            <strong>{primaryAudience.name}</strong>
          </div>
          <span className="room-switch" aria-hidden="true">
            →
          </span>
          <div>
            <span className="field-label">Same premise, Room B</span>
            <strong>{comparisonAudience.name}</strong>
          </div>
        </div>

        <div className="form-body signature-form-body">
          <label className="premise-label" htmlFor="premise">
            <span className="field-label">Your premise</span>
            <textarea
              id="premise"
              name="premise"
              value={premise}
              onChange={(event) => onPremiseChange(event.target.value)}
              maxLength={800}
              minLength={3}
              rows={4}
              required
              readOnly={mode === "demo"}
              aria-describedby="premise-help"
            />
          </label>
          <div className="hero-room-grid">
            <section className="hero-room-card" aria-label="Room A">
              <span className="room-letter">A</span>
              <AudienceSelector
                idPrefix="primary"
                selection={primarySelection}
                onChange={onPrimarySelectionChange}
                onValidityChange={onPrimaryValidityChange}
                disabled={isBusy || mode === "demo"}
              />
            </section>
            <section
              className="hero-room-card hero-room-card-emphasis"
              aria-label="Room B"
            >
              <span className="room-letter">B</span>
              <AudienceSelector
                idPrefix="comparison"
                selection={comparisonSelection}
                onChange={onComparisonSelectionChange}
                onValidityChange={onComparisonValidityChange}
                disabled={isBusy || mode === "demo"}
              />
            </section>
          </div>
        </div>
        <div className="form-footer">
          <p id="premise-help">
            {mode === "demo"
              ? "Exact reviewed input; no model API will be called."
              : `An observation, topic, or rough setup. ${premise.length}/800`}
          </p>
          <div className="hero-actions">
            <button
              className="secondary-button"
              type="button"
              disabled={isBusy}
              onClick={onRoomAOnly}
            >
              Room A only
            </button>
            <button className="primary-button" type="submit" disabled={isBusy}>
              {isBusy
                ? busySlot === "primary"
                  ? "Building Room A…"
                  : "Building Room B…"
                : mode === "demo"
                  ? "Run reviewed two-room demo"
                  : "Compare both rooms"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
