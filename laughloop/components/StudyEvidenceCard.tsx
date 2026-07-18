export type StudyEvidenceStatus = {
  participantCount: number;
  primaryComparisonCount: number;
  minimumPrimaryComparisons: number;
  winRateExcludingTies: number | null;
  thresholdMet: boolean;
};

export function StudyEvidenceCard({
  evidence,
}: {
  evidence: StudyEvidenceStatus;
}) {
  if (
    !evidence.thresholdMet ||
    evidence.primaryComparisonCount < evidence.minimumPrimaryComparisons ||
    evidence.winRateExcludingTies === null
  ) {
    return null;
  }

  return (
    <aside className="study-evidence-card" aria-label="Human study evidence">
      <div>
        <span className="eyebrow">Blinded human study</span>
        <strong>
          {(evidence.winRateExcludingTies * 100).toFixed(1)}% LaughLoop win rate
        </strong>
      </div>
      <p>
        {evidence.participantCount} participants ·{" "}
        {evidence.primaryComparisonCount} primary comparisons · ties excluded
        only from the rate
      </p>
      <a href="/study">See the study method</a>
    </aside>
  );
}
