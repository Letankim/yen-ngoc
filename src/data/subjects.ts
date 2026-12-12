import gdqpData from "./gdqp.json";
import gpslData from "./gpsl.json";
import tinhocData from "./tinhoc.json";
import vskstData from "./vskst.json";
import type { Question, SubjectId, SubjectInfo } from "@/types/quiz";

export const GPSL_QUESTIONS: Question[] = gpslData as Question[];
export const GDQP_QUESTIONS: Question[] = gdqpData as Question[];
export const VSKST_QUESTIONS: Question[] = vskstData as Question[];
export const TINHOC_QUESTIONS: Question[] = tinhocData as Question[];

export const ALL_QUESTIONS_BY_SUBJECT: Record<SubjectId, Question[]> = {
  gpsl: GPSL_QUESTIONS,
  gdqp: GDQP_QUESTIONS,
  vskst: VSKST_QUESTIONS,
  tinhoc: TINHOC_QUESTIONS,
};

export const ALL_QUESTIONS: Question[] = [
  ...GPSL_QUESTIONS,
  ...GDQP_QUESTIONS,
  ...VSKST_QUESTIONS,
  ...TINHOC_QUESTIONS,
];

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
      "Bao gồm 13 bài học từ Đại cương, Hệ cơ xương, Thần kinh, Tuần hoàn, Hô hấp, Tiêu hóa đến Định nhóm máu.",
    accentColor: "#0E745E",
    badgeBg: "#EDF7F4",
    totalQuestions: GPSL_QUESTIONS.length,
    chapters: uniqueChapters(GPSL_QUESTIONS),
  },
  {
    id: "gdqp",
    code: "GDQP-AN",
    name: "Giáo dục Quốc phòng – An ninh",
    shortName: "GDQP – An ninh",
    description:
      "Gồm 7 chuyên đề trọng tâm với câu hỏi trắc nghiệm 4 lựa chọn và Đúng/Sai kèm giải thích ngắn gọn.",
    accentColor: "#143D60",
    badgeBg: "#EDF3F8",
    totalQuestions: GDQP_QUESTIONS.length,
    chapters: uniqueChapters(GDQP_QUESTIONS),
  },
  {
    id: "vskst",
    code: "VS-KST",
    name: "Vi sinh – Ký sinh trùng",
    shortName: "Vi sinh – KST",
    description:
      "Gồm 7 chuyên đề trọng tâm về Cầu khuẩn, Vi khuẩn đường ruột – Tả, các vi khuẩn gây bệnh khác, Virus Cúm – Sởi và Ký sinh trùng.",
    accentColor: "#4338CA",
    badgeBg: "#EEF2FF",
    totalQuestions: VSKST_QUESTIONS.length,
    chapters: uniqueChapters(VSKST_QUESTIONS),
  },
  {
    id: "tinhoc",
    code: "TIN",
    name: "Tin học",
    shortName: "Tin học",
    description:
      "Gồm 6 chương Năng lực số từ An toàn số, Quản lý tệp, Soạn thảo văn bản, Bảng tính, Trình chiếu đến Cộng tác trực tuyến.",
    accentColor: "#0369A1",
    badgeBg: "#F0F9FF",
    totalQuestions: TINHOC_QUESTIONS.length,
    chapters: uniqueChapters(TINHOC_QUESTIONS),
  },
];

export const SUBJECT_MAP: Record<SubjectId, SubjectInfo> = {
  gpsl: SUBJECTS[0],
  gdqp: SUBJECTS[1],
  vskst: SUBJECTS[2],
  tinhoc: SUBJECTS[3],
};
