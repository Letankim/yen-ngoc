import { NextResponse } from "next/server";
import { ensureDbReady, getPool, SEED_USERS, verifyPassword, withAutoInit } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { getUserProgress } from "@/lib/progress-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SEEDED_USERNAMES = new Set(SEED_USERS.map((u) => u.username.toLowerCase()));

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = (body.username ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ tài khoản và mật khẩu." },
        { status: 400 }
      );
    }

    const pool = getPool();
    let res = await withAutoInit(() =>
      pool.query<{
        id: number;
        username: string;
        display_name: string;
        password_hash: string;
      }>(
        "SELECT id, username, display_name, password_hash FROM users WHERE LOWER(username) = $1 LIMIT 1",
        [username]
      )
    );

    if (res.rowCount === 0 && SEEDED_USERNAMES.has(username)) {
      await ensureDbReady();
      res = await pool.query<{
        id: number;
        username: string;
        display_name: string;
        password_hash: string;
      }>(
        "SELECT id, username, display_name, password_hash FROM users WHERE LOWER(username) = $1 LIMIT 1",
        [username]
      );
    }

    if (res.rowCount === 0) {
      return NextResponse.json(
        { error: "Tài khoản hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    const user = res.rows[0];
    if (!verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        { error: "Tài khoản hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    await setSessionCookie({
      id: user.id,
      username: user.username,
      displayName: user.display_name,
    });

    const progress = await getUserProgress(user.id);

    return NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.display_name,
      },
      progress,
    });
  } catch (err) {
    console.error("[POST /api/auth/login]", err);
    return NextResponse.json(
      { error: "Hệ thống đang bận. Vui lòng thử lại sau ít phút." },
      { status: 500 }
    );
  }
}
