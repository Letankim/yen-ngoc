import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { clearUserQuestionAttempt } from "@/lib/progress-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = (await req.json()) as { questionId?: string };
    if (!body.questionId) {
      return NextResponse.json({ error: "Thiếu mã câu hỏi." }, { status: 400 });
    }

    await clearUserQuestionAttempt(user.id, body.questionId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[POST /api/progress/clear-attempt]", err);
    return NextResponse.json({ error: "Không thể đặt lại câu hỏi." }, { status: 500 });
  }
}
