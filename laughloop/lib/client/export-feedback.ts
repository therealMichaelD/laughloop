import {
  buildFeedbackExport,
  feedbackExportFilename,
} from "@/lib/client/feedback-store";
import type { HumanFeedbackRecord } from "@/lib/schemas";

export function downloadFeedbackJson(records: HumanFeedbackRecord[]) {
  const now = new Date();
  const payload = buildFeedbackExport(records, now.toISOString());
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = feedbackExportFilename(now);
  anchor.style.display = "none";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
