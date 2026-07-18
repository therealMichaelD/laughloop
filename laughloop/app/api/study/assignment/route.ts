import { NextResponse } from "next/server";

import { createBalancedAssignment } from "@/lib/study/assignment";
import { AssignmentRequestSchema } from "@/lib/study/schemas";
import { getStudyAssignmentData } from "@/lib/server/study-data";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The assignment request was not valid JSON." },
      { status: 400 },
    );
  }

  const parsed = AssignmentRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "The study assignment request was invalid." },
      { status: 400 },
    );
  }

  try {
    const data = getStudyAssignmentData(parsed.data.preview);
    if (parsed.data.studyVersion !== data.publicPacket.studyVersion) {
      return NextResponse.json(
        { error: "This study version is no longer available. Refresh the page." },
        { status: 409 },
      );
    }
    return NextResponse.json(
      createBalancedAssignment({
        ...data,
        anonymousParticipantId: parsed.data.anonymousParticipantId,
      }),
    );
  } catch (error) {
    const message =
      error instanceof Error && /awaiting (enough approved|owner approval)/i.test(error.message)
        ? "The study is awaiting human review of its joke pairs. Please check back after the owner freezes the study."
        : "The study assignment could not be created. Please try again.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
