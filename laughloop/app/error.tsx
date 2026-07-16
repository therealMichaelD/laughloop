"use client";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <main className="fatal-error">
      <p className="eyebrow">LaughLoop hit an unexpected page error</p>
      <h1>Your premise may still be in the form.</h1>
      <p>Try restoring the page without discarding the rest of the session.</p>
      <button className="primary-button" type="button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
