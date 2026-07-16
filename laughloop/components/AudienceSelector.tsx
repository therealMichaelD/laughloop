"use client";

import { useState } from "react";

import {
  AUDIENCE_PRESET_LIST,
  audienceFromDraft,
  DEFAULT_CUSTOM_AUDIENCE_DRAFT,
  type CustomAudienceDraft,
} from "@/lib/audience";
import type { AudiencePresetId, AudienceSelection } from "@/lib/schemas";

type AudienceSelectorProps = {
  idPrefix: string;
  selection: AudienceSelection;
  onChange: (selection: AudienceSelection) => void;
  onValidityChange?: (valid: boolean) => void;
  disabled?: boolean;
};

function FieldSelect(props: {
  id: string;
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label htmlFor={props.id}>
      <span>{props.label}</span>
      <select
        id={props.id}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      >
        {props.options.map((option) => (
          <option key={option} value={option}>
            {option.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AudienceSelector({
  idPrefix,
  selection,
  onChange,
  onValidityChange,
  disabled,
}: AudienceSelectorProps) {
  const [draft, setDraft] = useState<CustomAudienceDraft>(() => {
    if (selection.kind !== "custom") return DEFAULT_CUSTOM_AUDIENCE_DRAFT;
    const profile = selection.profile;
    return {
      name: profile.name,
      venue: profile.venue,
      relationship: profile.relationship,
      topicFamiliarity: profile.topicFamiliarity,
      localeContext: profile.localeContext ?? "",
      ageContext: profile.ageContext ?? "",
      tonePreferences: profile.tonePreferences.join(", "),
      energy: profile.energy,
      edgeTolerance: profile.edgeTolerance,
      avoidTopics: profile.avoidTopics.join(", "),
      notes: profile.notes ?? "",
    };
  });
  const [validationError, setValidationError] = useState("");

  function updateDraft<Key extends keyof CustomAudienceDraft>(
    key: Key,
    value: CustomAudienceDraft[Key],
  ) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    try {
      const profile = audienceFromDraft(next);
      setValidationError("");
      onValidityChange?.(true);
      onChange({ kind: "custom", profile });
    } catch (error) {
      onValidityChange?.(false);
      setValidationError(
        error instanceof Error ? error.message : "Complete the custom audience.",
      );
    }
  }

  return (
    <div className="audience-selector">
      <label htmlFor={`${idPrefix}-audience`}>
        <span className="field-label">Room</span>
        <select
          id={`${idPrefix}-audience`}
          value={selection.kind === "preset" ? selection.presetId : "custom"}
          disabled={disabled}
          onChange={(event) => {
            const value = event.target.value;
            if (value === "custom") {
              const profile = audienceFromDraft(draft);
              setValidationError("");
              onValidityChange?.(true);
              onChange({ kind: "custom", profile });
              return;
            }
            onValidityChange?.(true);
            onChange({
              kind: "preset",
              presetId: value as AudiencePresetId,
            });
          }}
        >
          {AUDIENCE_PRESET_LIST.map((audience) => (
            <option key={audience.id} value={audience.id}>
              {audience.name}
            </option>
          ))}
          <option value="custom">Custom audience…</option>
        </select>
      </label>

      {selection.kind === "custom" ? (
        <fieldset className="audience-editor" disabled={disabled}>
          <legend>Custom room details</legend>
          <div className="audience-editor-grid">
            <label htmlFor={`${idPrefix}-name`}>
              <span>Name</span>
              <input
                id={`${idPrefix}-name`}
                value={draft.name}
                maxLength={80}
                onChange={(event) => updateDraft("name", event.target.value)}
              />
            </label>
            <label htmlFor={`${idPrefix}-venue`}>
              <span>Venue or situation</span>
              <input
                id={`${idPrefix}-venue`}
                value={draft.venue}
                maxLength={160}
                onChange={(event) => updateDraft("venue", event.target.value)}
              />
            </label>
            <FieldSelect
              id={`${idPrefix}-relationship`}
              label="Relationship"
              value={draft.relationship}
              options={["strangers", "acquaintances", "coworkers", "friends", "family"]}
              onChange={(value) =>
                updateDraft(
                  "relationship",
                  value as CustomAudienceDraft["relationship"],
                )
              }
            />
            <FieldSelect
              id={`${idPrefix}-familiarity`}
              label="Topic familiarity"
              value={draft.topicFamiliarity}
              options={["low", "medium", "high"]}
              onChange={(value) =>
                updateDraft(
                  "topicFamiliarity",
                  value as CustomAudienceDraft["topicFamiliarity"],
                )
              }
            />
            <label htmlFor={`${idPrefix}-locale`}>
              <span>Locale or context (optional)</span>
              <input
                id={`${idPrefix}-locale`}
                value={draft.localeContext}
                maxLength={160}
                onChange={(event) =>
                  updateDraft("localeContext", event.target.value)
                }
              />
            </label>
            <label htmlFor={`${idPrefix}-age`}>
              <span>Age context (optional)</span>
              <input
                id={`${idPrefix}-age`}
                value={draft.ageContext}
                maxLength={120}
                onChange={(event) => updateDraft("ageContext", event.target.value)}
              />
            </label>
            <label htmlFor={`${idPrefix}-tone`}>
              <span>Tone preferences, comma separated</span>
              <input
                id={`${idPrefix}-tone`}
                value={draft.tonePreferences}
                maxLength={220}
                onChange={(event) =>
                  updateDraft("tonePreferences", event.target.value)
                }
              />
            </label>
            <FieldSelect
              id={`${idPrefix}-energy`}
              label="Energy"
              value={draft.energy}
              options={["low", "medium", "high"]}
              onChange={(value) =>
                updateDraft("energy", value as CustomAudienceDraft["energy"])
              }
            />
            <FieldSelect
              id={`${idPrefix}-edge`}
              label="Edge tolerance"
              value={draft.edgeTolerance}
              options={["clean", "light", "medium", "high"]}
              onChange={(value) =>
                updateDraft(
                  "edgeTolerance",
                  value as CustomAudienceDraft["edgeTolerance"],
                )
              }
            />
            <label htmlFor={`${idPrefix}-avoid`}>
              <span>Avoided topics, comma separated</span>
              <input
                id={`${idPrefix}-avoid`}
                value={draft.avoidTopics}
                maxLength={320}
                onChange={(event) =>
                  updateDraft("avoidTopics", event.target.value)
                }
              />
            </label>
            <label className="wide-field" htmlFor={`${idPrefix}-notes`}>
              <span>Notes (optional)</span>
              <textarea
                id={`${idPrefix}-notes`}
                value={draft.notes}
                rows={2}
                maxLength={500}
                onChange={(event) => updateDraft("notes", event.target.value)}
              />
            </label>
          </div>
          {validationError ? (
            <p className="field-error" role="alert">
              Complete the required custom-audience fields before generating.
            </p>
          ) : (
            <p className="field-help">
              Lists are trimmed and deduplicated before validation.
            </p>
          )}
        </fieldset>
      ) : null}
    </div>
  );
}
