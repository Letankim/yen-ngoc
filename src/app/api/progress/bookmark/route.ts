import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { toggleUserBookmark } from "@/lib/progress-repo";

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
      bookmarked?: boolean;
    };

    if (!body.questionId) {
      return NextResponse.json({ error: "Thiếu mã câu hỏi." }, { status: 400 });
    }

    const bookmarked = await toggleUserBookmark(
      user.id,
      body.questionId,
      body.bookmarked
    );

    return NextResponse.json({ ok: true, bookmarked });
  } catch (err) {
    console.error("[POST /api/progress/bookmark]", err);
    return NextResponse.json({ error: "Không thể cập nhật đánh dấu." }, { status: 500 });
  }
}
