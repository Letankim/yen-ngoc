import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserProgress } from "@/lib/progress-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }
    const progress = await getUserProgress(user.id);
    return NextResponse.json({ progress });
  } catch (err) {
    console.error("[GET /api/progress]", err);
    return NextResponse.json(
      { error: "Không thể tải tiến độ học." },
      { status: 500 }
    );
  }
}
