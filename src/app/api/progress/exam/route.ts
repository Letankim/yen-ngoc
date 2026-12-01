import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { saveUserExamResult } from "@/lib/progress-repo";
import type { ExamRecord, OptionKey, SubjectId } from "@/types/quiz";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = (await req.json()) as {
      record?: ExamRecord;
      answers?: Array<{
        questionId: string;
        subjectId: SubjectId;
        selected?: OptionKey;
        isCorrect: boolean;
      }>;
    };

    if (!body.record || !body.record.id) {
      return NextResponse.json({ error: "Dữ liệu bài thi không hợp lệ." }, { status: 400 });
    }

    await saveUserExamResult(user.id, body.record, body.answers ?? []);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[POST /api/progress/exam]", err);
    return NextResponse.json({ error: "Không thể lưu kết quả thi thử." }, { status: 500 });
  }
}
