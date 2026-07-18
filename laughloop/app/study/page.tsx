import type { Metadata } from "next";
import Link from "next/link";

import { StudyClient } from "@/components/study/StudyClient";
import { getStudyOverview } from "@/lib/server/study-data";

export const metadata: Metadata = {
  title: "Blinded audience-fit study — LaughLoop",
  description: "Anonymous pairwise testing for LaughLoop's audience-fit hypothesis.",
};

export default async function StudyPage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string | string[] }>;
}) {
  const previewRequested = (await searchParams).preview === "1";
  const preview = previewRequested && process.env.NODE_ENV !== "production";
  const { studyVersion, title } = getStudyOverview(preview);

  return (
    <main className="study-shell">
      <header className="study-header">
        <Link className="wordmark" href="/">
          LaughLoop<span>↻</span>
        </Link>
        <span className="study-header-label">Blinded audience-fit study</span>
      </header>
      <StudyClient
        studyVersion={studyVersion}
        title={title}
        preview={preview}
      />
    </main>
  );
}
