import gdqpData from "./gdqp.json";
import gpslData from "./gpsl.json";
import type { Question, SubjectId, SubjectInfo } from "@/types/quiz";

export const GPSL_QUESTIONS: Question[] = gpslData as Question[];
export const GDQP_QUESTIONS: Question[] = gdqpData as Question[];

export const ALL_QUESTIONS_BY_SUBJECT: Record<SubjectId, Question[]> = {
  gpsl: GPSL_QUESTIONS,
  gdqp: GDQP_QUESTIONS,
};

export const ALL_QUESTIONS: Question[] = [...GPSL_QUESTIONS, ...GDQP_QUESTIONS];

function uniqueChapters(questions: Question[]): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const q of questions) {
    if (!seen.has(q.chapter)) {
      seen.add(q.chapter);
      list.push(q.chapter);
    }
  }
  return list;
}

export const SUBJECTS: SubjectInfo[] = [
  {
    id: "gpsl",
    code: "GPSL",
    name: "Giải phẫu – Sinh lý",
    shortName: "Giải phẫu – Sinh lý",
    description:
      "Ngân hàng 250 câu hỏi trắc nghiệm bao phủ 13 bài học từ Đại cương, Hệ cơ xương, Thần kinh, Tuần hoàn đến Thực hành định nhóm máu.",
    sourceNote: "Ngân hàng câu hỏi GPSL TCYS26E1 – TCCT26E1 (250 câu)",
    accentColor: "#0E7C66",
    badgeBg: "#ECFDF5",
    totalQuestions: GPSL_QUESTIONS.length,
    chapters: uniqueChapters(GPSL_QUESTIONS),
  },
  {
    id: "gdqp",
    code: "GDQP-AN",
    name: "Giáo dục Quốc phòng – An ninh",
    shortName: "GDQP – An ninh",
    description:
      "Bộ 120 câu hỏi ôn thi trắc nghiệm & Đúng/Sai gồm 7 chuyên đề, được đối chiếu chuẩn xác theo Giáo trình GDQP-AN 2024.",
    sourceNote: "Bộ câu hỏi ôn thi GDQP-AN 2026 & Giáo trình GT GDQP 01 (2024)",
    accentColor: "#0F3D5E",
    badgeBg: "#EFF6FF",
    totalQuestions: GDQP_QUESTIONS.length,
    chapters: uniqueChapters(GDQP_QUESTIONS),
  },
];

export const SUBJECT_MAP: Record<SubjectId, SubjectInfo> = {
  gpsl: SUBJECTS[0],
  gdqp: SUBJECTS[1],
};
