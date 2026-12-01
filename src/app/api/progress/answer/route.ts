import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { recordUserAnswer } from "@/lib/progress-repo";
import type { OptionKey, SubjectId } from "@/types/quiz";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = (await req.json()) as {
      questionId?: string;
      subjectId?: SubjectId;
      questionNumber?: number;
      selected?: OptionKey;
      isCorrect?: boolean;
      answeredAt?: number;
    };

    if (
      !body.questionId ||
      !body.subjectId ||
      typeof body.questionNumber !== "number" ||
      !body.selected ||
      typeof body.isCorrect !== "boolean"
    ) {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
    }

    await recordUserAnswer(user.id, {
      questionId: body.questionId,
      subjectId: body.subjectId,
      questionNumber: body.questionNumber,
      selected: body.selected,
      isCorrect: body.isCorrect,
      answeredAt: body.answeredAt,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[POST /api/progress/answer]", err);
    return NextResponse.json({ error: "Không thể lưu câu trả lời." }, { status: 500 });
  }
}
