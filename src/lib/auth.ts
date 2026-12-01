import crypto from "crypto";
import { cookies } from "next/headers";
import { getPool, withAutoInit } from "@/lib/db";

export const SESSION_COOKIE_NAME = "ongdode_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface SessionUser {
  id: number;
  username: string;
  displayName: string;
}

interface TokenPayload {
  uid: number;
  u: string;
  d?: string;
  exp: number;
}

function getSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.DATABASE_URL ||
    "ongdode-fallback-dev-secret-2026"
  );
}

function sign(data: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
}

export function createSessionToken(user: {
  id: number;
  username: string;
  displayName: string;
}): string {
  const payload: TokenPayload = {
    uid: user.id,
    u: user.username,
    d: user.displayName,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = sign(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = sign(encoded);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as TokenPayload;
    if (
      typeof payload.uid !== "number" ||
      typeof payload.u !== "string" ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: {
  id: number;
  username: string;
  displayName: string;
}): Promise<void> {
  const token = createSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  if (typeof payload.d === "string" && payload.d.length > 0) {
    return {
      id: payload.uid,
      username: payload.u,
      displayName: payload.d,
    };
  }

  // Legacy cookie fallback without embedded displayName
  return withAutoInit(async () => {
    const pool = getPool();
    const res = await pool.query<{
      id: number;
      username: string;
      display_name: string;
    }>("SELECT id, username, display_name FROM users WHERE id = $1 LIMIT 1", [
      payload.uid,
    ]);

    if (res.rowCount === 0) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
    };
  });
}
