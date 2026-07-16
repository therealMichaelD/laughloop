"use client";

import { useState } from "react";

import type { JokeCandidate, RewriteResult } from "@/lib/schemas";

type RewriteComparisonProps = {
  original: JokeCandidate;
  rewrite: RewriteResult;
  editedText: string;
  source: "live" | "session_cache" | "golden_demo";
  onEdit: (value: string) => void;
};

export function RewriteComparison({
  original,
  rewrite,
  editedText,
  source,
  onEdit,
}: RewriteComparisonProps) {
  const [copyStatus, setCopyStatus] = useState("");

  async function copyRewrite() {
    try {
      await navigator.clipboard.writeText(editedText);
      setCopyStatus("Copied.");
    } catch {
      setCopyStatus("Copy failed—select the text manually.");
    }
  }

  return (
    <section className="rewrite-comparison" aria-labelledby="rewrite-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Human-controlled result</p>
          <h2 id="rewrite-title">Original beside rewrite</h2>
        </div>
        <p className={`source-badge source-${source}`}>
          {source === "golden_demo"
            ? "Reviewed offline replay rewrite"
            : source === "session_cache"
              ? "Reused this session"
              : "Live Gemma rewrite"}
        </p>
      </div>
      <div className="rewrite-grid">
        <article>
          <span className="field-label">Original</span>
          <p className="ranked-joke">{original.jokeText}</p>
        </article>
        <article>
          <label htmlFor="edited-rewrite">
            <span className="field-label">Editable rewrite</span>
            <textarea
              id="edited-rewrite"
              rows={7}
              maxLength={900}
              value={editedText}
              onChange={(event) => onEdit(event.target.value)}
            />
          </label>
          <button type="button" className="secondary-button" onClick={copyRewrite}>
            Copy rewrite
          </button>
          <span className="copy-status" role="status">
            {copyStatus}
          </span>
        </article>
      </div>
      <dl className="rewrite-details">
        <div>
          <dt>What changed</dt>
          <dd>{rewrite.changeSummary}</dd>
        </div>
        <div>
          <dt>Intentionally preserved</dt>
          <dd>{rewrite.preservedElements.join(", ") || "The central premise"}</dd>
        </div>
        <div>
          <dt>Remaining risk</dt>
          <dd>{rewrite.remainingRisk}</dd>
        </div>
      </dl>
    </section>
  );
}
