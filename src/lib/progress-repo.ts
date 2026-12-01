import { ensureDbReady, getPool } from "@/lib/db";
import type {
  ExamRecord,
  OptionKey,
  ProgressStore,
  QuestionProgress,
  SubjectId,
} from "@/types/quiz";

const VALID_OPTIONS = new Set<string>(["A", "B", "C", "D"]);
const VALID_SUBJECTS = new Set<string>(["gpsl", "gdqp"]);

function inferSubjectId(questionId: string, explicit?: string): SubjectId {
  if (explicit && VALID_SUBJECTS.has(explicit)) {
    return explicit as SubjectId;
  }
  return questionId.startsWith("gdqp-") ? "gdqp" : "gpsl";
}

export async function getUserProgress(userId: number): Promise<ProgressStore> {
  await ensureDbReady();
  const pool = getPool();

  const [qRes, eRes, sRes] = await Promise.all([
    pool.query<{
      question_id: string;
      attempts: number;
      correct_count: number;
      wrong_count: number;
      last_selected: string | null;
      last_is_correct: boolean | null;
      last_answered_at: string | null;
      bookmarked: boolean;
    }>(
      `SELECT question_id, attempts, correct_count, wrong_count,
              last_selected, last_is_correct, last_answered_at, bookmarked
       FROM user_question_progress
       WHERE user_id = $1`,
      [userId]
    ),
    pool.query<{
      exam_id: string;
      subject_id: string;
      subject_name: string;
      total_questions: number;
      correct_count: number;
      score10: number;
      duration_seconds: number;
      completed_at: string;
      question_ids: string[] | null;
      answers: Record<string, OptionKey> | null;
    }>(
      `SELECT exam_id, subject_id, subject_name, total_questions, correct_count,
              score10, duration_seconds, completed_at, question_ids, answers
       FROM user_exam_history
       WHERE user_id = $1
       ORDER BY completed_at DESC
       LIMIT 50`,
      [userId]
    ),
    pool.query<{
      subject_id: string;
      last_visited_number: number;
    }>(
      `SELECT subject_id, last_visited_number
       FROM user_subject_state
       WHERE user_id = $1`,
      [userId]
    ),
  ]);

  const questions: Record<string, QuestionProgress> = {};
  for (const row of qRes.rows) {
    questions[row.question_id] = {
      attempts: row.attempts,
      correctCount: row.correct_count,
      wrongCount: row.wrong_count,
      lastSelected:
        row.last_selected && VALID_OPTIONS.has(row.last_selected)
          ? (row.last_selected as OptionKey)
          : undefined,
      lastIsCorrect: row.last_is_correct === null ? undefined : row.last_is_correct,
      lastAnsweredAt: row.last_answered_at ? Number(row.last_answered_at) : undefined,
      bookmarked: row.bookmarked,
    };
  }

  const examHistory: ExamRecord[] = eRes.rows.map((row) => ({
    id: row.exam_id,
    subjectId: inferSubjectId("", row.subject_id),
    subjectName: row.subject_name,
    totalQuestions: row.total_questions,
    correctCount: row.correct_count,
    score10: Number(row.score10),
    durationSeconds: row.duration_seconds,
    completedAt: Number(row.completed_at),
    questionIds: Array.isArray(row.question_ids) ? row.question_ids : undefined,
    answers: row.answers ?? undefined,
  }));

  const lastVisitedBySubject: Partial<Record<SubjectId, number>> = {};
  for (const row of sRes.rows) {
    if (VALID_SUBJECTS.has(row.subject_id)) {
      lastVisitedBySubject[row.subject_id as SubjectId] = row.last_visited_number;
    }
  }

  return {
    questions,
    examHistory,
    lastVisitedBySubject,
  };
}

export async function recordUserAnswer(
  userId: number,
  params: {
    questionId: string;
    subjectId: SubjectId;
    questionNumber: number;
    selected: OptionKey;
    isCorrect: boolean;
    answeredAt?: number;
  }
): Promise<void> {
  await ensureDbReady();
  const pool = getPool();
  const ts = params.answeredAt ?? Date.now();
  const correctDelta = params.isCorrect ? 1 : 0;
  const wrongDelta = params.isCorrect ? 0 : 1;

  await pool.query(
    `INSERT INTO user_question_progress (
       user_id, question_id, subject_id, attempts, correct_count, wrong_count,
       last_selected, last_is_correct, last_answered_at, bookmarked, updated_at
     ) VALUES ($1, $2, $3, 1, $4, $5, $6, $7, $8, FALSE, NOW())
     ON CONFLICT (user_id, question_id) DO UPDATE SET
       attempts = user_question_progress.attempts + 1,
       correct_count = user_question_progress.correct_count + $4,
       wrong_count = user_question_progress.wrong_count + $5,
       last_selected = $6,
       last_is_correct = $7,
       last_answered_at = $8,
       updated_at = NOW()`,
    [
      userId,
      params.questionId,
      params.subjectId,
      correctDelta,
      wrongDelta,
      params.selected,
      params.isCorrect,
      ts,
    ]
  );

  await pool.query(
    `INSERT INTO user_subject_state (user_id, subject_id, last_visited_number, updated_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (user_id, subject_id) DO UPDATE SET
       last_visited_number = $3,
       updated_at = NOW()`,
    [userId, params.subjectId, params.questionNumber]
  );
}

export async function toggleUserBookmark(
  userId: number,
  questionId: string,
  bookmarked?: boolean
): Promise<boolean> {
  await ensureDbReady();
  const pool = getPool();
  const subjectId = inferSubjectId(questionId);

  if (typeof bookmarked === "boolean") {
    const res = await pool.query<{ bookmarked: boolean }>(
      `INSERT INTO user_question_progress (
         user_id, question_id, subject_id, attempts, correct_count, wrong_count, bookmarked, updated_at
       ) VALUES ($1, $2, $3, 0, 0, 0, $4, NOW())
       ON CONFLICT (user_id, question_id) DO UPDATE SET
         bookmarked = $4,
         updated_at = NOW()
       RETURNING bookmarked`,
      [userId, questionId, subjectId, bookmarked]
    );
    return res.rows[0].bookmarked;
  }

  const res = await pool.query<{ bookmarked: boolean }>(
    `INSERT INTO user_question_progress (
       user_id, question_id, subject_id, attempts, correct_count, wrong_count, bookmarked, updated_at
     ) VALUES ($1, $2, $3, 0, 0, 0, TRUE, NOW())
     ON CONFLICT (user_id, question_id) DO UPDATE SET
       bookmarked = NOT user_question_progress.bookmarked,
       updated_at = NOW()
     RETURNING bookmarked`,
    [userId, questionId, subjectId]
  );
  return res.rows[0].bookmarked;
}

export async function clearUserQuestionAttempt(
  userId: number,
  questionId: string
): Promise<void> {
  await ensureDbReady();
  const pool = getPool();
  await pool.query(
    `UPDATE user_question_progress
     SET last_selected = NULL, updated_at = NOW()
     WHERE user_id = $1 AND question_id = $2`,
    [userId, questionId]
  );
}

export async function saveUserExamResult(
  userId: number,
  record: ExamRecord,
  answers: Array<{
    questionId: string;
    subjectId: SubjectId;
    selected?: OptionKey;
    isCorrect: boolean;
  }>
): Promise<void> {
  await ensureDbReady();
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `INSERT INTO user_exam_history (
         user_id, exam_id, subject_id, subject_name, total_questions, correct_count,
         score10, duration_seconds, completed_at, question_ids, answers
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb)
       ON CONFLICT (user_id, exam_id) DO NOTHING`,
      [
        userId,
        record.id,
        record.subjectId,
        record.subjectName,
        record.totalQuestions,
        record.correctCount,
        record.score10,
        record.durationSeconds,
        record.completedAt,
        JSON.stringify(record.questionIds ?? null),
        JSON.stringify(record.answers ?? null),
      ]
    );

    const nowTs = Date.now();
    for (const item of answers) {
      if (!item.selected) continue;
      const correctDelta = item.isCorrect ? 1 : 0;
      const wrongDelta = item.isCorrect ? 0 : 1;

      await client.query(
        `INSERT INTO user_question_progress (
           user_id, question_id, subject_id, attempts, correct_count, wrong_count,
           last_selected, last_is_correct, last_answered_at, bookmarked, updated_at
         ) VALUES ($1, $2, $3, 1, $4, $5, $6, $7, $8, FALSE, NOW())
         ON CONFLICT (user_id, question_id) DO UPDATE SET
           attempts = user_question_progress.attempts + 1,
           correct_count = user_question_progress.correct_count + $4,
           wrong_count = user_question_progress.wrong_count + $5,
           last_selected = $6,
           last_is_correct = $7,
           last_answered_at = $8,
           updated_at = NOW()`,
        [
          userId,
          item.questionId,
          item.subjectId,
          correctDelta,
          wrongDelta,
          item.selected,
          item.isCorrect,
          nowTs,
        ]
      );
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function resetUserSubjectProgress(
  userId: number,
  subjectId: SubjectId
): Promise<void> {
  await ensureDbReady();
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(
      "DELETE FROM user_question_progress WHERE user_id = $1 AND subject_id = $2",
      [userId, subjectId]
    );
    await client.query(
      "DELETE FROM user_subject_state WHERE user_id = $1 AND subject_id = $2",
      [userId, subjectId]
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Smart non-destructive sync from browser localStorage into PostgreSQL.
 * - Preserves newer answers (by lastAnsweredAt)
 * - Merges counts with GREATEST so progress is never reduced
 * - Merges bookmarked with OR
 * - Inserts missing examHistory records without duplicating
 */
export async function syncLocalProgressToDb(
  userId: number,
  localStore: Partial<ProgressStore>
): Promise<{ mergedQuestions: number; mergedExams: number }> {
  await ensureDbReady();
  const pool = getPool();
  const client = await pool.connect();

  let mergedQuestions = 0;
  let mergedExams = 0;

  try {
    await client.query("BEGIN");

    const questions = localStore.questions ?? {};
    for (const [questionId, q] of Object.entries(questions)) {
      if (!questionId || !q) continue;
      if (!q.attempts && !q.bookmarked) continue;
      const subjectId = inferSubjectId(questionId);
      const lastSelected =
        q.lastSelected && VALID_OPTIONS.has(q.lastSelected) ? q.lastSelected : null;
      const lastIsCorrect =
        typeof q.lastIsCorrect === "boolean" ? q.lastIsCorrect : null;
      const lastAnsweredAt =
        typeof q.lastAnsweredAt === "number" ? Math.trunc(q.lastAnsweredAt) : null;

      await client.query(
        `INSERT INTO user_question_progress (
           user_id, question_id, subject_id, attempts, correct_count, wrong_count,
           last_selected, last_is_correct, last_answered_at, bookmarked, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
         ON CONFLICT (user_id, question_id) DO UPDATE SET
           attempts = GREATEST(user_question_progress.attempts, EXCLUDED.attempts),
           correct_count = GREATEST(user_question_progress.correct_count, EXCLUDED.correct_count),
           wrong_count = GREATEST(user_question_progress.wrong_count, EXCLUDED.wrong_count),
           bookmarked = user_question_progress.bookmarked OR EXCLUDED.bookmarked,
           last_selected = CASE
             WHEN COALESCE(EXCLUDED.last_answered_at, 0) > COALESCE(user_question_progress.last_answered_at, 0)
             THEN EXCLUDED.last_selected
             ELSE COALESCE(user_question_progress.last_selected, EXCLUDED.last_selected)
           END,
           last_is_correct = CASE
             WHEN COALESCE(EXCLUDED.last_answered_at, 0) > COALESCE(user_question_progress.last_answered_at, 0)
             THEN EXCLUDED.last_is_correct
             ELSE COALESCE(user_question_progress.last_is_correct, EXCLUDED.last_is_correct)
           END,
           last_answered_at = GREATEST(
             COALESCE(user_question_progress.last_answered_at, 0),
             COALESCE(EXCLUDED.last_answered_at, 0)
           ),
           updated_at = NOW()`,
        [
          userId,
          questionId,
          subjectId,
          Math.max(0, Math.trunc(q.attempts || 0)),
          Math.max(0, Math.trunc(q.correctCount || 0)),
          Math.max(0, Math.trunc(q.wrongCount || 0)),
          lastSelected,
          lastIsCorrect,
          lastAnsweredAt,
          Boolean(q.bookmarked),
        ]
      );
      mergedQuestions++;
    }

    const examHistory = Array.isArray(localStore.examHistory)
      ? localStore.examHistory
      : [];
    for (const rec of examHistory) {
      if (!rec || !rec.id || !rec.subjectId) continue;
      const res = await client.query(
        `INSERT INTO user_exam_history (
           user_id, exam_id, subject_id, subject_name, total_questions, correct_count,
           score10, duration_seconds, completed_at, question_ids, answers
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb)
         ON CONFLICT (user_id, exam_id) DO NOTHING`,
        [
          userId,
          rec.id,
          inferSubjectId("", rec.subjectId),
          rec.subjectName || "",
          Math.max(1, Math.trunc(rec.totalQuestions || 1)),
          Math.max(0, Math.trunc(rec.correctCount || 0)),
          Number(rec.score10 || 0),
          Math.max(0, Math.trunc(rec.durationSeconds || 0)),
          Math.trunc(rec.completedAt || Date.now()),
          JSON.stringify(rec.questionIds ?? null),
          JSON.stringify(rec.answers ?? null),
        ]
      );
      if ((res.rowCount ?? 0) > 0) mergedExams++;
    }

    const lastVisited = localStore.lastVisitedBySubject ?? {};
    for (const [subj, num] of Object.entries(lastVisited)) {
      if (!VALID_SUBJECTS.has(subj) || typeof num !== "number") continue;
      await client.query(
        `INSERT INTO user_subject_state (user_id, subject_id, last_visited_number, updated_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (user_id, subject_id) DO NOTHING`,
        [userId, subj, Math.trunc(num)]
      );
    }

    await client.query("COMMIT");
    return { mergedQuestions, mergedExams };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
