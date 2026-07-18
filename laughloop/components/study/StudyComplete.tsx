export function StudyComplete({
  participantId,
  completedCount,
  preview,
  exportError,
  onExport,
  onReset,
}: {
  participantId: string;
  completedCount: number;
  preview: boolean;
  exportError?: string;
  onExport: () => void;
  onReset: () => void;
}) {
  return (
    <section className="study-panel study-complete" aria-labelledby="complete-title">
      {preview ? (
        <div className="synthetic-watermark">
          Synthetic preview — do not return this export as human data
        </div>
      ) : null}
      <p className="eyebrow">Complete</p>
      <h1 id="complete-title">Thank you for reading the room.</h1>
      <p>
        You completed {completedCount} anonymous comparisons. Export the JSON file
        and return it to the project owner using the method they gave you.
      </p>
      <dl className="study-completion-details">
        <div><dt>Anonymous participant ID</dt><dd>{participantId}</dd></div>
        <div><dt>Completion code</dt><dd>{participantId.slice(-6).toUpperCase()}</dd></div>
      </dl>
      {exportError ? <p className="study-error" role="alert">{exportError}</p> : null}
      <div className="study-actions">
        <button className="primary-button" type="button" onClick={onExport}>
          Export responses
        </button>
        <button className="text-button danger-text" type="button" onClick={onReset}>
          Reset this study
        </button>
      </div>
      <p className="study-privacy">
        The export contains opaque candidate IDs and your answers. It excludes
        source labels, prompts, model scores, browser fingerprints, names, and email addresses.
      </p>
    </section>
  );
}
