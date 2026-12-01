import { Pool } from "pg";
import crypto from "crypto";

declare global {
  // eslint-disable-next-line no-var
  var __ongdodePgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __ongdodeDbInitPromise: Promise<void> | undefined;
}

function buildConnectionString(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    // Remove sslmode query param so pg uses our explicit ssl config cleanly with Aiven CA
    parsed.searchParams.delete("sslmode");
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export function getPool(): Pool {
  if (!globalThis.__ongdodePgPool) {
    const rawUrl = process.env.DATABASE_URL;
    if (!rawUrl) {
      throw new Error("Thiếu biến môi trường DATABASE_URL.");
    }
    const isLocal =
      rawUrl.includes("localhost") || rawUrl.includes("127.0.0.1");

    globalThis.__ongdodePgPool = new Pool({
      connectionString: buildConnectionString(rawUrl),
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    });
  }
  return globalThis.__ongdodePgPool;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export const SEED_USERS = [
  { username: "ongdodecute", displayName: "Ong dò dẽ", password: "123456789" },
  { username: "tankim", displayName: "Tấn Kim", password: "123456789" },
];

async function initSchemaAndSeed(): Promise<void> {
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(64) UNIQUE NOT NULL,
      display_name VARCHAR(120) NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS user_question_progress (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      question_id VARCHAR(32) NOT NULL,
      subject_id VARCHAR(16) NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER NOT NULL DEFAULT 0,
      wrong_count INTEGER NOT NULL DEFAULT 0,
      last_selected VARCHAR(4),
      last_is_correct BOOLEAN,
      last_answered_at BIGINT,
      bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, question_id)
    );

    CREATE INDEX IF NOT EXISTS idx_uqp_user_subject
    ON user_question_progress (user_id, subject_id);

    CREATE TABLE IF NOT EXISTS user_exam_history (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      exam_id VARCHAR(64) NOT NULL,
      subject_id VARCHAR(16) NOT NULL,
      subject_name VARCHAR(160) NOT NULL,
      total_questions INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      score10 DOUBLE PRECISION NOT NULL,
      duration_seconds INTEGER NOT NULL,
      completed_at BIGINT NOT NULL,
      question_ids JSONB,
      answers JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, exam_id)
    );

    CREATE INDEX IF NOT EXISTS idx_ueh_user_completed
    ON user_exam_history (user_id, completed_at DESC);

    CREATE TABLE IF NOT EXISTS user_subject_state (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject_id VARCHAR(16) NOT NULL,
      last_visited_number INTEGER NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, subject_id)
    );
  `);

  for (const u of SEED_USERS) {
    const existing = await pool.query<{ id: number }>(
      "SELECT id FROM users WHERE username = $1 LIMIT 1",
      [u.username]
    );
    if (existing.rowCount === 0) {
      const pwHash = hashPassword(u.password);
      await pool.query(
        `INSERT INTO users (username, display_name, password_hash)
         VALUES ($1, $2, $3)
         ON CONFLICT (username) DO NOTHING`,
        [u.username, u.displayName, pwHash]
      );
    }
  }
}

export async function ensureDbReady(): Promise<void> {
  if (!globalThis.__ongdodeDbInitPromise) {
    globalThis.__ongdodeDbInitPromise = initSchemaAndSeed().catch((err) => {
      globalThis.__ongdodeDbInitPromise = undefined;
      throw err;
    });
  }
  return globalThis.__ongdodeDbInitPromise;
}

export async function withAutoInit<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const pgErr = err as { code?: string } | null;
    if (pgErr?.code === "42P01") {
      await ensureDbReady();
      return fn();
    }
    throw err;
  }
}
