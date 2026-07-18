export function StudyProgress({ current, total }: { current: number; total: number }) {
  const percent = Math.round((current / total) * 100);
  return (
    <div className="study-progress" aria-label={`Trial ${current} of ${total}`}>
      <div className="study-progress-copy">
        <span>Comparison {current} of {total}</span>
        <span>{percent}%</span>
      </div>
      <div className="study-progress-track" aria-hidden="true">
        <span style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
