import type { RequestMode } from "@/lib/schemas";

type DemoModeBannerProps = {
  mode: RequestMode;
  approvedCaseCount: number;
  busy?: boolean;
  onModeChange: (mode: RequestMode) => void;
};

export function DemoModeBanner({
  mode,
  approvedCaseCount,
  busy,
  onModeChange,
}: DemoModeBannerProps) {
  if (mode === "demo") {
    return (
      <div className="demo-banner" role="status">
        <div>
          <strong>Reviewed offline replay — fixed cached output</strong>
          <p>
            No model API is called. Return to the live playground to try your
            own premise or custom room.
          </p>
        </div>
        <button
          className="secondary-button"
          type="button"
          disabled={busy}
          onClick={() => onModeChange("live")}
        >
          Return to live playground
        </button>
      </div>
    );
  }

  return (
    <div className="demo-entry">
      <span>
        <strong>Live playground:</strong>{" "}enter any premise and use a preset
        or custom room. {" "}
        {approvedCaseCount > 0
          ? `${approvedCaseCount} reviewed offline replay${approvedCaseCount === 1 ? " is" : "s are"} also ready.`
          : "Offline scenarios exist as drafts and are unavailable until human review."}
      </span>
      <button
        type="button"
        className="demo-signature-button"
        disabled={approvedCaseCount === 0 || busy}
        onClick={() => onModeChange("demo")}
      >
        Run reviewed two-room demo
      </button>
    </div>
  );
}
