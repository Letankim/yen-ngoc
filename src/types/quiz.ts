export type SubjectId = "gpsl" | "gdqp" | "vskst" | "tinhoc";

export type OptionKey = "A" | "B" | "C" | "D";

export type QuestionType = "mcq" | "true_false";

export interface Question {
  id: string;
  subjectId: SubjectId;
  number: number;
  type: QuestionType;
  chapter: string;
  question: string;
  options: Partial<Record<OptionKey, string>>;
  answer: OptionKey;
  explanation: string;
}

export interface SubjectInfo {
  id: SubjectId;
  code: string;
  name: string;
  shortName: string;
  description: string;
  accentColor: string;
  badgeBg: string;
  totalQuestions: number;
  chapters: string[];
}

export interface QuestionProgress {
  attempts: number;
  correctCount: number;
  wrongCount: number;
  lastSelected?: OptionKey;
  lastIsCorrect?: boolean;
  lastAnsweredAt?: number;
  bookmarked: boolean;
}

export interface ExamRecord {
  id: string;
  subjectId: SubjectId;
  subjectName: string;
  totalQuestions: number;
  correctCount: number;
  score10: number;
  durationSeconds: number;
  completedAt: number;
  questionIds?: string[];
  answers?: Record<string, OptionKey>;
}

export interface ProgressStore {
  questions: Record<string, QuestionProgress>;
  examHistory: ExamRecord[];
  lastVisitedBySubject: Partial<Record<SubjectId, number>>;
}

export type FilterStatus = "all" | "unlearned" | "learned" | "wrong" | "bookmarked";

export type AppView = "dashboard" | "study" | "exam" | "exam-review" | "wrong-review";

export interface AuthUser {
  id: number;
  username: string;
  displayName: string;
}
