"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  ExamRecord,
  OptionKey,
  ProgressStore,
  Question,
  QuestionProgress,
  SubjectId,
} from "@/types/quiz";

const STORAGE_KEY = "yenngoc_quiz_progress_v1";

const DEFAULT_STORE: ProgressStore = {
  questions: {},
  examHistory: [],
  lastVisitedBySubject: {},
};

export function useQuizProgress() {
  const [store, setStore] = useState<ProgressStore>(DEFAULT_STORE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ProgressStore>;
        setStore({
          questions: parsed.questions ?? {},
          examHistory: parsed.examHistory ?? [],
          lastVisitedBySubject: parsed.lastVisitedBySubject ?? {},
        });
      }
    } catch {
      // Ignore corrupted localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  const persist = useCallback((updater: (prev: ProgressStore) => ProgressStore) => {
    setStore((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const recordAnswer = useCallback(
    (question: Question, selected: OptionKey) => {
      const isCorrect = selected === question.answer;
      persist((prev) => {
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
              lastAnsweredAt: Date.now(),
            },
          },
          lastVisitedBySubject: {
            ...prev.lastVisitedBySubject,
            [question.subjectId]: question.number,
          },
        };
      });
    },
    [persist]
  );

  const toggleBookmark = useCallback(
    (questionId: string) => {
      persist((prev) => {
        const existing: QuestionProgress = prev.questions[questionId] ?? {
          attempts: 0,
          correctCount: 0,
          wrongCount: 0,
          bookmarked: false,
        };
        return {
          ...prev,
          questions: {
            ...prev.questions,
            [questionId]: {
              ...existing,
              bookmarked: !existing.bookmarked,
            },
          },
        };
      });
    },
    [persist]
  );

  const clearQuestionAttempt = useCallback(
    (questionId: string) => {
      persist((prev) => {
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
    },
    [persist]
  );

  const saveExamResult = useCallback(
    (
      record: ExamRecord,
      answers: Array<{ question: Question; selected?: OptionKey }>
    ) => {
      persist((prev) => {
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
            lastAnsweredAt: Date.now(),
          };
        }
        return {
          ...prev,
          questions: updatedQuestions,
          examHistory: [record, ...prev.examHistory].slice(0, 30),
        };
      });
    },
    [persist]
  );

  const resetSubjectProgress = useCallback(
    (subjectId: SubjectId) => {
      persist((prev) => {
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
    },
    [persist]
  );

  return {
    store,
    hydrated,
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
