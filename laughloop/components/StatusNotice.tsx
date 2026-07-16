type StatusNoticeProps = {
  tone: "info" | "error" | "success";
  title: string;
  children: React.ReactNode;
};

export function StatusNotice({
  tone,
  title,
  children,
}: StatusNoticeProps) {
  return (
    <div className={`status-notice status-${tone}`} role="status">
      <strong>{title}</strong>
      <div>{children}</div>
    </div>
  );
}
