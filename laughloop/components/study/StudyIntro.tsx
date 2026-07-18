export function StudyIntro({
  title,
  preview,
  storageWarning,
  error,
  onStart,
  starting,
}: {
  title: string;
  preview: boolean;
  storageWarning?: string;
  error?: string;
  onStart: () => void;
  starting: boolean;
}) {
  return (
    <section className="study-panel study-intro" aria-labelledby="study-title">
      {preview ? (
        <div className="synthetic-watermark">
          Synthetic preview — never counted as study evidence
        </div>
      ) : null}
      <p className="eyebrow">Anonymous product evaluation</p>
      <h1 id="study-title">{title}</h1>
      <p className="study-lede">
        You will see eight short pairs of jokes for a described room. Choose
        which joke you think would work better for that room, rate each joke’s
        audience fit, and choose which feels more original.
      </p>
      <ul className="study-facts">
        <li>About 8–10 minutes</li>
        <li>No names, email addresses, demographics, audio, or video</li>
        <li>Humor is subjective; there are no universally correct answers</li>
        <li>You may stop at any time</li>
      </ul>
      <p className="study-privacy">
        Responses stay in this browser until you export the anonymous JSON file.
        The app does not send your answers to a database.
      </p>
      {storageWarning ? (
        <p className="study-warning" role="status">{storageWarning}</p>
      ) : null}
      {error ? <p className="study-error" role="alert">{error}</p> : null}
      <button
        className="primary-button"
        type="button"
        onClick={onStart}
        disabled={starting}
      >
        {starting ? "Preparing your assignment…" : "Start the study"}
      </button>
    </section>
  );
}
