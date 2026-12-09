import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { resetUserSubjectProgress } from "@/lib/progress-repo";
import type { SubjectId } from "@/types/quiz";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = (await req.json()) as { subjectId?: SubjectId };
    if (
      body.subjectId !== "gpsl" &&
      body.subjectId !== "gdqp" &&
      body.subjectId !== "vskst" &&
      body.subjectId !== "tinhoc"
    ) {
      return NextResponse.json({ error: "Môn học không hợp lệ." }, { status: 400 });
    }

    await resetUserSubjectProgress(user.id, body.subjectId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[POST /api/progress/reset]", err);
    return NextResponse.json({ error: "Không thể đặt lại tiến độ môn học." }, { status: 500 });
  }
}
