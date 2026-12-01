import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserProgress, syncLocalProgressToDb } from "@/lib/progress-repo";
import type { ProgressStore } from "@/types/quiz";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = (await req.json()) as { localStore?: Partial<ProgressStore> };
    const { mergedQuestions, mergedExams } = await syncLocalProgressToDb(
      user.id,
      body.localStore ?? {}
    );
    const progress = await getUserProgress(user.id);

    return NextResponse.json({
      progress,
      mergedQuestions,
      mergedExams,
    });
  } catch (err) {
    console.error("[POST /api/progress/sync]", err);
    return NextResponse.json(
      { error: "Không thể cập nhật dữ liệu học cũ. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
