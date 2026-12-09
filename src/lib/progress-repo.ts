import { getPool, withAutoInit } from "@/lib/db";
import type {
  ExamRecord,
  OptionKey,
  ProgressStore,
  QuestionProgress,
  SubjectId,
} from "@/types/quiz";

const VALID_OPTIONS = new Set<string>(["A", "B", "C", "D"]);
const VALID_SUBJECTS = new Set<string>(["gpsl", "gdqp", "vskst", "tinhoc"]);

function inferSubjectId(questionId: string, explicit?: string): SubjectId {
  if (explicit && VALID_SUBJECTS.has(explicit)) {
    return explicit as SubjectId;
  }
  if (questionId.startsWith("gdqp-")) return "gdqp";
  if (questionId.startsWith("vskst-")) return "vskst";
  if (questionId.startsWith("tinhoc-")) return "tinhoc";
  return "gpsl";
}

interface QuestionRowJson {
  question_id: string;
  attempts: number;
  correct_count: number;
  wrong_count: number;
  last_selected: string | null;
  last_is_correct: boolean | null;
  last_answered_at: number | string | null;
  bookmarked: boolean;
}

interface ExamRowJson {
  exam_id: string;
  subject_id: string;
  subject_name: string;
  total_questions: number;
  correct_count: number;
  score10: number;
  duration_seconds: number;
  completed_at: number | string;
  question_ids: string[] | null;
  answers: Record<string, OptionKey> | null;
}

interface StateRowJson {
  subject_id: string;
  last_visited_number: number;
}

export async function getUserProgress(userId: number): Promise<ProgressStore> {
  return withAutoInit(async () => {
    const pool = getPool();
    const res = await pool.query<{
      questions: QuestionRowJson[];
      exams: ExamRowJson[];
      states: StateRowJson[];
    }>(
      `SELECT
        COALESCE(
          (SELECT json_agg(row_to_json(q))
           FROM (
             SELECT question_id, attempts, correct_count, wrong_count,
                    last_selected, last_is_correct, last_answered_at, bookmarked
             FROM user_question_progress
             WHERE user_id = $1
           ) q),
          '[]'::json
        ) AS questions,
        COALESCE(
          (SELECT json_agg(row_to_json(e))
           FROM (
             SELECT exam_id, subject_id, subject_name, total_questions, correct_count,
                    score10, duration_seconds, completed_at, question_ids, answers
             FROM user_exam_history
             WHERE user_id = $1
             ORDER BY completed_at DESC
             LIMIT 50
           ) e),
          '[]'::json
        ) AS exams,
        COALESCE(
          (SELECT json_agg(row_to_json(s))
           FROM (
             SELECT subject_id, last_visited_number
             FROM user_subject_state
             WHERE user_id = $1
           ) s),
          '[]'::json
        ) AS states`,
      [userId]
    );

    const row = res.rows[0];
    const questions: Record<string, QuestionProgress> = {};
    for (const q of row?.questions ?? []) {
      questions[q.question_id] = {
        attempts: q.attempts,
        correctCount: q.correct_count,
        wrongCount: q.wrong_count,
        lastSelected:
          q.last_selected && VALID_OPTIONS.has(q.last_selected)
            ? (q.last_selected as OptionKey)
            : undefined,
        lastIsCorrect: q.last_is_correct === null ? undefined : q.last_is_correct,
        lastAnsweredAt: q.last_answered_at ? Number(q.last_answered_at) : undefined,
        bookmarked: q.bookmarked,
      };
    }

    const examHistory: ExamRecord[] = (row?.exams ?? []).map((e) => ({
      id: e.exam_id,
      subjectId: inferSubjectId("", e.subject_id),
      subjectName: e.subject_name,
      totalQuestions: e.total_questions,
      correctCount: e.correct_count,
      score10: Number(e.score10),
      durationSeconds: e.duration_seconds,
      completedAt: Number(e.completed_at),
      questionIds: Array.isArray(e.question_ids) ? e.question_ids : undefined,
      answers: e.answers ?? undefined,
    }));

    const lastVisitedBySubject: Partial<Record<SubjectId, number>> = {};
    for (const s of row?.states ?? []) {
      if (VALID_SUBJECTS.has(s.subject_id)) {
        lastVisitedBySubject[s.subject_id as SubjectId] = s.last_visited_number;
      }
    }

    return {
      questions,
      examHistory,
      lastVisitedBySubject,
    };
  });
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
  return withAutoInit(async () => {
    const pool = getPool();
    const ts = params.answeredAt ?? Date.now();
    const correctDelta = params.isCorrect ? 1 : 0;
    const wrongDelta = params.isCorrect ? 0 : 1;

    await pool.query(
      `WITH upsert_q AS (
         INSERT INTO user_question_progress (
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
           updated_at = NOW()
       ),
       upsert_s AS (
         INSERT INTO user_subject_state (user_id, subject_id, last_visited_number, updated_at)
         VALUES ($1, $3, $9, NOW())
         ON CONFLICT (user_id, subject_id) DO UPDATE SET
           last_visited_number = $9,
           updated_at = NOW()
       )
       SELECT 1`,
      [
        userId,
        params.questionId,
        params.subjectId,
        correctDelta,
        wrongDelta,
        params.selected,
        params.isCorrect,
        ts,
        params.questionNumber,
      ]
    );
  });
}

export async function toggleUserBookmark(
  userId: number,
  questionId: string,
  bookmarked?: boolean
): Promise<boolean> {
  return withAutoInit(async () => {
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
  });
}

export async function clearUserQuestionAttempt(
  userId: number,
  questionId: string
): Promise<void> {
  return withAutoInit(async () => {
    const pool = getPool();
    await pool.query(
      `UPDATE user_question_progress
       SET last_selected = NULL, updated_at = NOW()
       WHERE user_id = $1 AND question_id = $2`,
      [userId, questionId]
    );
  });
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
  return withAutoInit(async () => {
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

      // Deduplicate by question_id so ON CONFLICT DO UPDATE never affects a row twice
      const deduped = new Map<
        string,
        {
          question_id: string;
          subject_id: string;
          correct_delta: number;
          wrong_delta: number;
          selected: OptionKey;
          is_correct: boolean;
        }
      >();
      for (const item of answers) {
        if (!item.selected) continue;
        deduped.set(item.questionId, {
          question_id: item.questionId,
          subject_id: item.subjectId,
          correct_delta: item.isCorrect ? 1 : 0,
          wrong_delta: item.isCorrect ? 0 : 1,
          selected: item.selected,
          is_correct: item.isCorrect,
        });
      }

      if (deduped.size > 0) {
        const nowTs = Date.now();
        await client.query(
          `INSERT INTO user_question_progress (
             user_id, question_id, subject_id, attempts, correct_count, wrong_count,
             last_selected, last_is_correct, last_answered_at, bookmarked, updated_at
           )
           SELECT
             $1, x.question_id, x.subject_id, 1, x.correct_delta, x.wrong_delta,
             x.selected, x.is_correct, $3, FALSE, NOW()
           FROM jsonb_to_recordset($2::jsonb) AS x(
             question_id text,
             subject_id text,
             correct_delta int,
             wrong_delta int,
             selected text,
             is_correct boolean
           )
           ON CONFLICT (user_id, question_id) DO UPDATE SET
             attempts = user_question_progress.attempts + 1,
             correct_count = user_question_progress.correct_count + EXCLUDED.correct_count,
             wrong_count = user_question_progress.wrong_count + EXCLUDED.wrong_count,
             last_selected = EXCLUDED.last_selected,
             last_is_correct = EXCLUDED.last_is_correct,
             last_answered_at = EXCLUDED.last_answered_at,
             updated_at = NOW()`,
          [userId, JSON.stringify(Array.from(deduped.values())), nowTs]
        );
      }

      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  });
}

export async function resetUserSubjectProgress(
  userId: number,
  subjectId: SubjectId
): Promise<void> {
  return withAutoInit(async () => {
    const pool = getPool();
    await pool.query(
      `WITH del_q AS (
         DELETE FROM user_question_progress WHERE user_id = $1 AND subject_id = $2
       ),
       del_s AS (
         DELETE FROM user_subject_state WHERE user_id = $1 AND subject_id = $2
       )
       SELECT 1`,
      [userId, subjectId]
    );
  });
}

/**
 * Smart non-destructive batched sync from browser localStorage into PostgreSQL.
 * Runs in O(1) SQL round-trips regardless of how many questions/exams exist.
 */
export async function syncLocalProgressToDb(
  userId: number,
  localStore: Partial<ProgressStore>
): Promise<{ mergedQuestions: number; mergedExams: number }> {
  return withAutoInit(async () => {
    const pool = getPool();
    const client = await pool.connect();

    let mergedQuestions = 0;
    let mergedExams = 0;

    try {
      await client.query("BEGIN");

      const questionRows: Array<{
        question_id: string;
        subject_id: string;
        attempts: number;
        correct_count: number;
        wrong_count: number;
        last_selected: string | null;
        last_is_correct: boolean | null;
        last_answered_at: number | null;
        bookmarked: boolean;
      }> = [];

      const questions = localStore.questions ?? {};
      for (const [questionId, q] of Object.entries(questions)) {
        if (!questionId || !q) continue;
        if (!q.attempts && !q.bookmarked) continue;
        questionRows.push({
          question_id: questionId,
          subject_id: inferSubjectId(questionId),
          attempts: Math.max(0, Math.trunc(q.attempts || 0)),
          correct_count: Math.max(0, Math.trunc(q.correctCount || 0)),
          wrong_count: Math.max(0, Math.trunc(q.wrongCount || 0)),
          last_selected:
            q.lastSelected && VALID_OPTIONS.has(q.lastSelected) ? q.lastSelected : null,
          last_is_correct:
            typeof q.lastIsCorrect === "boolean" ? q.lastIsCorrect : null,
          last_answered_at:
            typeof q.lastAnsweredAt === "number" ? Math.trunc(q.lastAnsweredAt) : null,
          bookmarked: Boolean(q.bookmarked),
        });
      }

      if (questionRows.length > 0) {
        await client.query(
          `INSERT INTO user_question_progress (
             user_id, question_id, subject_id, attempts, correct_count, wrong_count,
             last_selected, last_is_correct, last_answered_at, bookmarked, updated_at
           )
           SELECT
             $1, x.question_id, x.subject_id, x.attempts, x.correct_count, x.wrong_count,
             x.last_selected, x.last_is_correct, x.last_answered_at, x.bookmarked, NOW()
           FROM jsonb_to_recordset($2::jsonb) AS x(
             question_id text,
             subject_id text,
             attempts int,
             correct_count int,
             wrong_count int,
             last_selected text,
             last_is_correct boolean,
             last_answered_at bigint,
             bookmarked boolean
           )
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
          [userId, JSON.stringify(questionRows)]
        );
        mergedQuestions = questionRows.length;
      }

      const examDeduped = new Map<
        string,
        {
          exam_id: string;
          subject_id: string;
          subject_name: string;
          total_questions: number;
          correct_count: number;
          score10: number;
          duration_seconds: number;
          completed_at: number;
          question_ids: string[] | null;
          answers: Record<string, OptionKey> | null;
        }
      >();
      const examHistory = Array.isArray(localStore.examHistory)
        ? localStore.examHistory
        : [];
      for (const rec of examHistory) {
        if (!rec || !rec.id || !rec.subjectId) continue;
        examDeduped.set(rec.id, {
          exam_id: rec.id,
          subject_id: inferSubjectId("", rec.subjectId),
          subject_name: rec.subjectName || "",
          total_questions: Math.max(1, Math.trunc(rec.totalQuestions || 1)),
          correct_count: Math.max(0, Math.trunc(rec.correctCount || 0)),
          score10: Number(rec.score10 || 0),
          duration_seconds: Math.max(0, Math.trunc(rec.durationSeconds || 0)),
          completed_at: Math.trunc(rec.completedAt || Date.now()),
          question_ids: Array.isArray(rec.questionIds) ? rec.questionIds : null,
          answers: rec.answers ?? null,
        });
      }

      if (examDeduped.size > 0) {
        const examRes = await client.query(
          `INSERT INTO user_exam_history (
             user_id, exam_id, subject_id, subject_name, total_questions, correct_count,
             score10, duration_seconds, completed_at, question_ids, answers
           )
           SELECT
             $1, x.exam_id, x.subject_id, x.subject_name, x.total_questions, x.correct_count,
             x.score10, x.duration_seconds, x.completed_at, x.question_ids, x.answers
           FROM jsonb_to_recordset($2::jsonb) AS x(
             exam_id text,
             subject_id text,
             subject_name text,
             total_questions int,
             correct_count int,
             score10 double precision,
             duration_seconds int,
             completed_at bigint,
             question_ids jsonb,
             answers jsonb
           )
           ON CONFLICT (user_id, exam_id) DO NOTHING
           RETURNING 1`,
          [userId, JSON.stringify(Array.from(examDeduped.values()))]
        );
        mergedExams = examRes.rowCount ?? 0;
      }

      const stateRows: Array<{ subject_id: string; last_visited_number: number }> = [];
      const lastVisited = localStore.lastVisitedBySubject ?? {};
      for (const [subj, num] of Object.entries(lastVisited)) {
        if (!VALID_SUBJECTS.has(subj) || typeof num !== "number") continue;
        stateRows.push({
          subject_id: subj,
          last_visited_number: Math.trunc(num),
        });
      }

      if (stateRows.length > 0) {
        await client.query(
          `INSERT INTO user_subject_state (user_id, subject_id, last_visited_number, updated_at)
           SELECT $1, x.subject_id, x.last_visited_number, NOW()
           FROM jsonb_to_recordset($2::jsonb) AS x(
             subject_id text,
             last_visited_number int
           )
           ON CONFLICT (user_id, subject_id) DO NOTHING`,
          [userId, JSON.stringify(stateRows)]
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
  });
}
