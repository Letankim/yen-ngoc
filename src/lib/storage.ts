"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AuthUser,
  ExamRecord,
  OptionKey,
  ProgressStore,
  Question,
  QuestionProgress,
  SubjectId,
} from "@/types/quiz";

export const LEGACY_STORAGE_KEY = "yenngoc_quiz_progress_v1";
const BACKUP_STORAGE_KEY = "yenngoc_quiz_progress_v1_synced_backup";

const DEFAULT_STORE: ProgressStore = {
  questions: {},
  examHistory: [],
  lastVisitedBySubject: {},
};

export interface LocalDataSummary {
  questionCount: number;
  examCount: number;
  rawStore: Partial<ProgressStore>;
}

export function readUnsyncedLocalData(): LocalDataSummary | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ProgressStore>;
    const qEntries = Object.values(parsed.questions ?? {}).filter(
      (q) => q && (q.attempts > 0 || q.bookmarked)
    );
    const exams = Array.isArray(parsed.examHistory) ? parsed.examHistory : [];
    if (qEntries.length === 0 && exams.length === 0) return null;
    return {
      questionCount: qEntries.length,
      examCount: exams.length,
      rawStore: parsed,
    };
  } catch {
    return null;
  }
}

async function postJson(url: string, body: unknown): Promise<void> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
}

export function useQuizProgress(
  user: AuthUser | null,
  initialProgress: ProgressStore | null,
  onSyncCompleted?: (info: { mergedQuestions: number; mergedExams: number }) => void,
  onSaveError?: (msg: string) => void
) {
  const [store, setStore] = useState<ProgressStore>(() => initialProgress ?? DEFAULT_STORE);
  const [loading, setLoading] = useState<boolean>(() => Boolean(user && !initialProgress));

  const onSyncRef = useRef(onSyncCompleted);
  const onErrRef = useRef(onSaveError);
  const initialProgressRef = useRef(initialProgress);
  onSyncRef.current = onSyncCompleted;
  onErrRef.current = onSaveError;
  initialProgressRef.current = initialProgress;

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) {
      setStore(DEFAULT_STORE);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const seed = initialProgressRef.current;

    if (seed) {
      setStore(seed);
      setLoading(false);
    } else {
      setLoading(true);
    }

    (async () => {
      try {
        const localData = readUnsyncedLocalData();
        if (localData) {
          const syncRes = await fetch("/api/progress/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ localStore: localData.rawStore }),
          });
          if (syncRes.ok) {
            const payload = (await syncRes.json()) as {
              progress: ProgressStore;
              mergedQuestions: number;
              mergedExams: number;
            };
            if (!cancelled) {
              setStore(payload.progress);
              // Keep backup copy and remove legacy key so switching users on the same browser won't re-import
              try {
                window.localStorage.setItem(
                  BACKUP_STORAGE_KEY,
                  window.localStorage.getItem(LEGACY_STORAGE_KEY) ?? ""
                );
                window.localStorage.removeItem(LEGACY_STORAGE_KEY);
              } catch {
                // ignore storage errors
              }
              if (payload.mergedQuestions > 0 || payload.mergedExams > 0) {
                onSyncRef.current?.({
                  mergedQuestions: payload.mergedQuestions,
                  mergedExams: payload.mergedExams,
                });
              }
            }
            return;
          }
        }

        // Skip redundant GET /api/progress if server/login already provided initialProgress
        if (seed) {
          return;
        }

        const res = await fetch("/api/progress", { cache: "no-store" });
        if (res.ok) {
          const payload = (await res.json()) as { progress: ProgressStore };
          if (!cancelled) {
            setStore(payload.progress);
          }
        }
      } catch {
        if (!cancelled && !seed) {
          onErrRef.current?.("Không thể tải tiến độ học. Vui lòng kiểm tra kết nối mạng.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const recordAnswer = useCallback(
    (question: Question, selected: OptionKey) => {
      const isCorrect = selected === question.answer;
      const answeredAt = Date.now();

      setStore((prev) => {
        const existing: QuestionProgress = prev.questions[question.id] ?? {
          attempts: 0,
          correctCount: 0,
          wrongCount: 0,
          bookmarked: false,
        };
        return {
          ...prev,
          questions: {
            ...prev.questions,
            [question.id]: {
              ...existing,
              attempts: existing.attempts + 1,
              correctCount: existing.correctCount + (isCorrect ? 1 : 0),
              wrongCount: existing.wrongCount + (isCorrect ? 0 : 1),
              lastSelected: selected,
              lastIsCorrect: isCorrect,
              lastAnsweredAt: answeredAt,
            },
          },
          lastVisitedBySubject: {
            ...prev.lastVisitedBySubject,
            [question.subjectId]: question.number,
          },
        };
      });

      postJson("/api/progress/answer", {
        questionId: question.id,
        subjectId: question.subjectId,
        questionNumber: question.number,
        selected,
        isCorrect,
        answeredAt,
      }).catch(() => {
        onSaveError?.("Không thể lưu đáp án. Vui lòng kiểm tra kết nối mạng.");
      });
    },
    [onSaveError]
  );

  const toggleBookmark = useCallback(
    (questionId: string) => {
      let nextBookmarked = true;
      setStore((prev) => {
        const existing: QuestionProgress = prev.questions[questionId] ?? {
          attempts: 0,
          correctCount: 0,
          wrongCount: 0,
          bookmarked: false,
        };
        nextBookmarked = !existing.bookmarked;
        return {
          ...prev,
          questions: {
            ...prev.questions,
            [questionId]: {
              ...existing,
              bookmarked: nextBookmarked,
            },
          },
        };
      });

      postJson("/api/progress/bookmark", {
        questionId,
        bookmarked: nextBookmarked,
      }).catch(() => {
        onSaveError?.("Không thể cập nhật đánh dấu. Vui lòng thử lại.");
      });
    },
    [onSaveError]
  );

  const clearQuestionAttempt = useCallback(
    (questionId: string) => {
      setStore((prev) => {
        const existing = prev.questions[questionId];
        if (!existing) return prev;
        return {
          ...prev,
          questions: {
            ...prev.questions,
            [questionId]: {
              ...existing,
              lastSelected: undefined,
            },
          },
        };
      });

      postJson("/api/progress/clear-attempt", { questionId }).catch(() => {
        // Non-critical retry UI clear
      });
    },
    []
  );

  const saveExamResult = useCallback(
    (
      record: ExamRecord,
      answers: Array<{ question: Question; selected?: OptionKey }>
    ) => {
      const nowTs = Date.now();
      setStore((prev) => {
        const updatedQuestions = { ...prev.questions };
        for (const item of answers) {
          if (!item.selected) continue;
          const isCorrect = item.selected === item.question.answer;
          const existing: QuestionProgress = updatedQuestions[item.question.id] ?? {
            attempts: 0,
            correctCount: 0,
            wrongCount: 0,
            bookmarked: false,
          };
          updatedQuestions[item.question.id] = {
            ...existing,
            attempts: existing.attempts + 1,
            correctCount: existing.correctCount + (isCorrect ? 1 : 0),
            wrongCount: existing.wrongCount + (isCorrect ? 0 : 1),
            lastSelected: item.selected,
            lastIsCorrect: isCorrect,
            lastAnsweredAt: nowTs,
          };
        }
        return {
          ...prev,
          questions: updatedQuestions,
          examHistory: [record, ...prev.examHistory].slice(0, 50),
        };
      });

      postJson("/api/progress/exam", {
        record,
        answers: answers.map((a) => ({
          questionId: a.question.id,
          subjectId: a.question.subjectId,
          selected: a.selected,
          isCorrect: a.selected === a.question.answer,
        })),
      }).catch(() => {
        onSaveError?.("Không thể lưu kết quả bài thi. Vui lòng kiểm tra kết nối mạng.");
      });
    },
    [onSaveError]
  );

  const resetSubjectProgress = useCallback(
    (subjectId: SubjectId) => {
      setStore((prev) => {
        const nextQuestions: Record<string, QuestionProgress> = {};
        for (const [key, val] of Object.entries(prev.questions)) {
          if (!key.startsWith(`${subjectId}-`)) {
            nextQuestions[key] = val;
          }
        }
        const nextVisited = { ...prev.lastVisitedBySubject };
        delete nextVisited[subjectId];
        return {
          ...prev,
          questions: nextQuestions,
          lastVisitedBySubject: nextVisited,
        };
      });

      postJson("/api/progress/reset", { subjectId }).catch(() => {
        onSaveError?.("Không thể đặt lại tiến độ. Vui lòng thử lại.");
      });
    },
    [onSaveError]
  );

  return {
    store,
    loading,
    recordAnswer,
    toggleBookmark,
    clearQuestionAttempt,
    saveExamResult,
    resetSubjectProgress,
  };
}

export function computeStats(
  questions: Question[],
  progressMap: Record<string, QuestionProgress>
) {
  let learned = 0;
  let mastered = 0;
  let wrong = 0;
  let bookmarked = 0;

  for (const q of questions) {
    const p = progressMap[q.id];
    if (!p) continue;
    if (p.bookmarked) bookmarked++;
    if (p.attempts > 0) {
      learned++;
      if (p.lastIsCorrect === true) mastered++;
      if (p.lastIsCorrect === false) wrong++;
    }
  }

  const total = questions.length;
  const unlearned = total - learned;
  const accuracy = learned > 0 ? Math.round((mastered / learned) * 100) : 0;
  const completion = total > 0 ? Math.round((learned / total) * 100) : 0;

  return {
    total,
    learned,
    unlearned,
    mastered,
    wrong,
    bookmarked,
    accuracy,
    completion,
  };
}
