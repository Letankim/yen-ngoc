"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  Col,
  Drawer,
  Modal,
  Progress,
  Radio,
  Row,
  Select,
  Tag,
} from "antd";
import {
  AppstoreOutlined,
  ArrowLeftOutlined,
  BookOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CloseCircleFilled,
  EditOutlined,
  ExclamationCircleOutlined,
  FileDoneOutlined,
  FlagFilled,
  FlagOutlined,
  LeftOutlined,
  LogoutOutlined,
  PlayCircleOutlined,
  RedoOutlined,
  RightOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { ALL_QUESTIONS_BY_SUBJECT, SUBJECTS, SUBJECT_MAP } from "@/data/subjects";
import type { ExamRecord, OptionKey, Question, SubjectId } from "@/types/quiz";

interface MockExamViewProps {
  subjectId: SubjectId;
  onChangeSubject: (subjectId: SubjectId) => void;
  onSaveExamResult: (
    record: ExamRecord,
    answers: Array<{ question: Question; selected?: OptionKey }>
  ) => void;
  onBackToStudy: () => void;
  onReviewWrong: () => void;
}

type ExamPhase = "setup" | "running" | "result";

export default function MockExamView({
  subjectId,
  onChangeSubject,
  onSaveExamResult,
  onBackToStudy,
  onReviewWrong,
}: MockExamViewProps) {
  const subject = SUBJECT_MAP[subjectId];
  const pool = ALL_QUESTIONS_BY_SUBJECT[subjectId];

  const [phase, setPhase] = useState<ExamPhase>("setup");
  const [questionCount, setQuestionCount] = useState<number>(Math.min(40, pool.length));
  const [timeMinutes, setTimeMinutes] = useState<number>(30);
  const [chapterScope, setChapterScope] = useState<string>("ALL");

  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [activeIdx, setActiveIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [durationUsed, setDurationUsed] = useState(0);
  const [reviewFilter, setReviewFilter] = useState<"all" | "wrong">("all");

  // Controlled modals & mobile sheet drawer (100% React 19 safe)
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // Refs to avoid timer drift and stale closures on auto-submit
  const examQuestionsRef = useRef<Question[]>(examQuestions);
  const answersRef = useRef<Record<string, OptionKey>>(answers);
  const startedAtRef = useRef<number>(startedAt);
  const submittedRef = useRef<boolean>(false);

  examQuestionsRef.current = examQuestions;
  answersRef.current = answers;
  startedAtRef.current = startedAt;

  const filteredPool = useMemo(() => {
    if (chapterScope === "ALL") return pool;
    return pool.filter((q) => q.chapter === chapterScope);
  }, [pool, chapterScope]);

  // Reset setup defaults when subject changes
  useEffect(() => {
    setPhase("setup");
    setChapterScope("ALL");
    setQuestionCount(Math.min(40, pool.length));
    setSubmitModalOpen(false);
    setExitModalOpen(false);
    setMobileSheetOpen(false);
  }, [subjectId, pool.length]);

  // Adjust questionCount if chapter scope shrinks available pool
  useEffect(() => {
    if (questionCount > filteredPool.length) {
      setQuestionCount(filteredPool.length);
    }
  }, [filteredPool.length, questionCount]);

  const executeSubmit = useCallback(() => {
    if (submittedRef.current) return;
    const questionsList = examQuestionsRef.current;
    if (questionsList.length === 0) return;
    submittedRef.current = true;

    const answerMap = answersRef.current;
    const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    setDurationUsed(elapsed);

    let correct = 0;
    const payload = questionsList.map((q) => {
      const sel = answerMap[q.id];
      if (sel === q.answer) correct++;
      return { question: q, selected: sel };
    });

    const score10 = Number(((correct / questionsList.length) * 10).toFixed(2));
    const record: ExamRecord = {
      id: `exam-${Date.now()}`,
      subjectId,
      subjectName: subject.name,
      totalQuestions: questionsList.length,
      correctCount: correct,
      score10,
      durationSeconds: elapsed,
      completedAt: Date.now(),
      questionIds: questionsList.map((q) => q.id),
      answers: { ...answerMap },
    };

    onSaveExamResult(record, payload);
    setSubmitModalOpen(false);
    setExitModalOpen(false);
    setMobileSheetOpen(false);
    setPhase("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [subjectId, subject.name, onSaveExamResult]);

  // Smooth 1-second interval while running
  useEffect(() => {
    if (phase !== "running") return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  // Auto-submit cleanly when timer hits 0
  useEffect(() => {
    if (phase === "running" && secondsLeft === 0 && startedAt > 0 && !submittedRef.current) {
      executeSubmit();
    }
  }, [phase, secondsLeft, startedAt, executeSubmit]);

  // Keyboard shortcuts during running exam (A-D / 1-4, Left/Right)
  useEffect(() => {
    if (phase !== "running" || submitModalOpen || exitModalOpen) return;
    const q = examQuestions[activeIdx];
    if (!q) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(i + 1, examQuestions.length - 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(i - 1, 0));
      } else {
        const keyMap: Record<string, OptionKey> = {
          a: "A",
          "1": "A",
          b: "B",
          "2": "B",
          c: "C",
          "3": "C",
          d: "D",
          "4": "D",
        };
        const mapped = keyMap[e.key.toLowerCase()];
        if (mapped && q.options[mapped]) {
          setAnswers((prev) => ({ ...prev, [q.id]: mapped }));
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, submitModalOpen, exitModalOpen, examQuestions, activeIdx]);

  const startExam = () => {
    const shuffled = [...filteredPool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const count = Math.max(1, Math.min(questionCount, shuffled.length));
    const picked = shuffled.slice(0, count);
    submittedRef.current = false;
    setExamQuestions(picked);
    setAnswers({});
    setFlaggedIds({});
    setActiveIdx(0);
    setSecondsLeft(timeMinutes * 60);
    setStartedAt(Date.now());
    setReviewFilter("all");
    setSubmitModalOpen(false);
    setExitModalOpen(false);
    setPhase("running");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const answeredCount = Object.keys(answers).length;
  const unansweredCount = Math.max(0, examQuestions.length - answeredCount);
  const flaggedCount = Object.values(flaggedIds).filter(Boolean).length;

  const jumpToFirstUnanswered = () => {
    const idx = examQuestions.findIndex((q) => !answers[q.id]);
    if (idx !== -1) {
      setActiveIdx(idx);
      setSubmitModalOpen(false);
    }
  };

  const resultStats = useMemo(() => {
    if (phase !== "result" || examQuestions.length === 0) return null;
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    const byChapter = new Map<string, { total: number; correct: number }>();

    for (const q of examQuestions) {
      const sel = answers[q.id];
      const ch = byChapter.get(q.chapter) ?? { total: 0, correct: 0 };
      ch.total++;
      if (!sel) {
        skipped++;
      } else if (sel === q.answer) {
        correct++;
        ch.correct++;
      } else {
        wrong++;
      }
      byChapter.set(q.chapter, ch);
    }
    const score10 = (correct / examQuestions.length) * 10;
    return {
      correct,
      wrong,
      skipped,
      score10,
      chapters: Array.from(byChapter.entries()).map(([chapter, v]) => ({
        chapter,
        ...v,
        pct: Math.round((v.correct / v.total) * 100),
      })),
    };
  }, [phase, examQuestions, answers]);

  // =========================================================
  // PHASE 1: SETUP
  // =========================================================
  if (phase === "setup") {
    const presetCounts = (
      filteredPool.length <= 50 ? [10, 20, 30] : [20, 40, 50]
    ).filter((n) => n < filteredPool.length);

    return (
      <div className="yn-container" style={{ maxWidth: 680 }}>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={onBackToStudy}
          style={{ marginBottom: 10, paddingLeft: 0, color: "#475569" }}
        >
          Quay lại luyện tập
        </Button>

        <div className="yn-panel" style={{ padding: "22px 24px" }}>
          <h1 className="yn-page-title" style={{ marginBottom: 4 }}>
            Thiết lập bài thi thử
          </h1>
          <p className="yn-page-subtitle" style={{ marginBottom: 22 }}>
            Câu hỏi được trộn ngẫu nhiên và tính giờ thực tế. Sau khi nộp bài, các câu làm sai sẽ
            tự động lưu vào mục <strong>Câu sai</strong> để ôn tập lại.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: "#0F172A", marginBottom: 6 }}>
                Môn thi
              </div>
              <Select
                value={subjectId}
                onChange={(val) => onChangeSubject(val as SubjectId)}
                style={{ width: "100%" }}
                options={SUBJECTS.map((s) => ({
                  label: `${s.name} (${s.totalQuestions} câu)`,
                  value: s.id,
                }))}
              />
            </div>

            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: "#0F172A", marginBottom: 6 }}>
                Phạm vi chuyên đề
              </div>
              <Select
                value={chapterScope}
                onChange={(val) => setChapterScope(val)}
                style={{ width: "100%" }}
                options={[
                  { label: `Tất cả chuyên đề (${pool.length} câu)`, value: "ALL" },
                  ...subject.chapters.map((ch) => ({
                    label: `${ch} (${pool.filter((q) => q.chapter === ch).length} câu)`,
                    value: ch,
                  })),
                ]}
              />
            </div>

            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: "#0F172A", marginBottom: 8 }}>
                Số lượng câu hỏi
              </div>
              <Radio.Group
                value={questionCount}
                onChange={(e) => setQuestionCount(e.target.value)}
                optionType="button"
                buttonStyle="solid"
                className="yn-radio-wrap"
              >
                {presetCounts.map((n) => (
                  <Radio.Button key={n} value={n}>
                    {n} câu
                  </Radio.Button>
                ))}
                <Radio.Button value={filteredPool.length}>
                  Tất cả ({filteredPool.length} câu)
                </Radio.Button>
              </Radio.Group>
            </div>

            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: "#0F172A", marginBottom: 8 }}>
                Thời gian làm bài
              </div>
              <Radio.Group
                value={timeMinutes}
                onChange={(e) => setTimeMinutes(e.target.value)}
                optionType="button"
                buttonStyle="solid"
                className="yn-radio-wrap"
              >
                <Radio.Button value={15}>15 phút</Radio.Button>
                <Radio.Button value={30}>30 phút</Radio.Button>
                <Radio.Button value={45}>45 phút</Radio.Button>
                <Radio.Button value={60}>60 phút</Radio.Button>
              </Radio.Group>
            </div>

            <div style={{ paddingTop: 6 }}>
              <Button
                type="primary"
                size="large"
                icon={<PlayCircleOutlined />}
                onClick={startExam}
                style={{
                  background: subject.accentColor,
                  borderColor: subject.accentColor,
                  paddingInline: 24,
                }}
              >
                Bắt đầu làm bài
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // PHASE 2: RUNNING EXAM
  // =========================================================
  if (phase === "running") {
    const q = examQuestions[activeIdx];
    if (!q) return null;
    const optKeys = (["A", "B", "C", "D"] as OptionKey[]).filter((k) => Boolean(q.options[k]));
    const isLowTime = secondsLeft < 120;
    const isFlagged = Boolean(flaggedIds[q.id]);

    const answerSheetContent = (
      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 12.5,
            marginBottom: 6,
            color: "#334155",
          }}
        >
          <span>
            Đã chọn: <strong className="tabular-nums">{answeredCount}/{examQuestions.length}</strong>
          </span>
          <span>
            Chưa làm: <strong className="tabular-nums">{unansweredCount}</strong>
          </span>
        </div>
        <Progress
          percent={Math.round((answeredCount / examQuestions.length) * 100)}
          size="small"
          strokeColor="#143D60"
          trailColor="#E2E8F0"
          showInfo={false}
          style={{ marginBottom: 12 }}
        />

        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            fontSize: 11.5,
            color: "#64748B",
            marginBottom: 10,
          }}
        >
          <span>
            <span
              style={{
                display: "inline-block",
                width: 8,
                height: 8,
                background: "#EFF6FF",
                border: "1px solid #93C5FD",
                marginRight: 4,
              }}
            />
            Đã chọn
          </span>
          <span>
            <span
              style={{
                display: "inline-block",
                width: 8,
                height: 8,
                background: "#FFFFFF",
                border: "1px solid #CBD5E1",
                marginRight: 4,
              }}
            />
            Chưa làm
          </span>
          <span>
            <span
              style={{
                display: "inline-block",
                width: 8,
                height: 8,
                background: "#D97706",
                marginRight: 4,
              }}
            />
            Đánh dấu ({flaggedCount})
          </span>
        </div>

        <div style={{ maxHeight: 360, overflowY: "auto", paddingRight: 4 }}>
          <div className="yn-nav-grid">
            {examQuestions.map((item, idx) => {
              const isAnswered = Boolean(answers[item.id]);
              const itemFlagged = Boolean(flaggedIds[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`yn-nav-tile tabular-nums ${isAnswered ? "is-answered" : ""} ${
                    idx === activeIdx ? "is-active" : ""
                  }`}
                  onClick={() => {
                    setActiveIdx(idx);
                    setMobileSheetOpen(false);
                  }}
                >
                  {idx + 1}
                  {itemFlagged && <span className="yn-nav-bookmark-dot" />}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid #E7ECF2" }}>
          <Button
            type="primary"
            block
            icon={<FileDoneOutlined />}
            onClick={() => {
              setMobileSheetOpen(false);
              setSubmitModalOpen(true);
            }}
          >
            Nộp bài ({answeredCount}/{examQuestions.length})
          </Button>
        </div>
      </div>
    );

    return (
      <div className="yn-container">
        {/* Exam Top Bar */}
        <div
          className="yn-panel"
          style={{
            padding: "12px 16px",
            marginBottom: 14,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14.5, color: "#0F172A" }}>
              Thi thử: {subject.shortName}
            </div>
            <div className="tabular-nums" style={{ fontSize: 12.5, color: "#64748B" }}>
              Đã chọn {answeredCount}/{examQuestions.length} câu
              {unansweredCount > 0 ? ` · Còn ${unansweredCount} câu chưa làm` : " · Đã hoàn thành"}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span
              className="tabular-nums"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                height: 36,
                padding: "0 11px",
                borderRadius: 4,
                border: `1px solid ${isLowTime ? "#FECACA" : "#CBD5E1"}`,
                background: isLowTime ? "#FEF2F2" : "#F8FAFC",
                color: isLowTime ? "#991B1B" : "#0F172A",
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              <ClockCircleOutlined />
              {formatTimer(secondsLeft)}
            </span>
            <Button icon={<LogoutOutlined />} onClick={() => setExitModalOpen(true)}>
              Thoát
            </Button>
            <Button
              type="primary"
              icon={<FileDoneOutlined />}
              onClick={() => setSubmitModalOpen(true)}
            >
              Nộp bài
            </Button>
          </div>
        </div>

        <Row gutter={[16, 16]}>
          <Col xs={24} lg={16}>
            <div className="yn-panel" style={{ padding: "18px 20px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  paddingBottom: 12,
                  marginBottom: 14,
                  borderBottom: "1px solid #E7ECF2",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Tag
                    style={{
                      background: "#143D60",
                      color: "#FFFFFF",
                      border: "none",
                      fontWeight: 700,
                      margin: 0,
                    }}
                    className="tabular-nums"
                  >
                    Câu {activeIdx + 1} / {examQuestions.length}
                  </Tag>
                  {answers[q.id] ? (
                    <Tag color="processing" style={{ margin: 0, fontSize: 12 }}>
                      Đã chọn {answers[q.id]}
                    </Tag>
                  ) : (
                    <Tag style={{ margin: 0, fontSize: 12 }}>Chưa chọn</Tag>
                  )}
                </div>

                <Button
                  size="small"
                  icon={isFlagged ? <FlagFilled style={{ color: "#D97706" }} /> : <FlagOutlined />}
                  onClick={() =>
                    setFlaggedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                  }
                  style={
                    isFlagged
                      ? { borderColor: "#F59E0B", color: "#B45309", background: "#FFFBEB" }
                      : undefined
                  }
                >
                  <span className="yn-hide-xs">{isFlagged ? "Đã gắn cờ" : "Xem lại"}</span>
                </Button>
              </div>

              <div style={{ fontSize: 12, color: "#64748B", marginBottom: 6 }}>{q.chapter}</div>
              <div className="yn-question-stem">{q.question}</div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {optKeys.map((key) => {
                  const selected = answers[q.id] === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`yn-option-btn ${selected ? "is-selected" : ""}`}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: key }))}
                    >
                      <span className="yn-option-badge">{key}</span>
                      <span style={{ flex: 1, paddingTop: 1 }}>{q.options[key]}</span>
                    </button>
                  );
                })}
              </div>

              {/* Zero-overflow responsive footer */}
              <div className="yn-question-footer">
                <div className="yn-footer-primary">
                  <Button
                    icon={<LeftOutlined />}
                    disabled={activeIdx === 0}
                    onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                  >
                    Câu trước
                  </Button>
                  {activeIdx < examQuestions.length - 1 ? (
                    <Button
                      type="primary"
                      icon={<RightOutlined />}
                      iconPosition="end"
                      onClick={() =>
                        setActiveIdx((i) => Math.min(examQuestions.length - 1, i + 1))
                      }
                    >
                      Tiếp theo
                    </Button>
                  ) : (
                    <Button
                      type="primary"
                      icon={<FileDoneOutlined />}
                      style={{ background: "#0E745E", borderColor: "#0E745E" }}
                      onClick={() => setSubmitModalOpen(true)}
                    >
                      Nộp bài
                    </Button>
                  )}
                </div>

                <div className="yn-footer-secondary yn-footer-secondary-mobile-only">
                  <Button
                    className="yn-mobile-grid-btn"
                    icon={<AppstoreOutlined />}
                    onClick={() => setMobileSheetOpen(true)}
                  >
                    Phiếu trả lời ({answeredCount}/{examQuestions.length})
                  </Button>
                </div>
              </div>
            </div>
          </Col>

          {/* Desktop Answer Sheet */}
          <Col xs={0} lg={8}>
            <div className="yn-panel" style={{ position: "sticky", top: 72 }}>
              <div
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid #E7ECF2",
                  fontWeight: 700,
                  fontSize: 14,
                  color: "#0F172A",
                }}
              >
                Phiếu trả lời
              </div>
              <div style={{ padding: 14 }}>{answerSheetContent}</div>
            </div>
          </Col>
        </Row>

        {/* Mobile Answer Sheet Drawer */}
        <Drawer
          title={
            <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>
              Phiếu trả lời ({answeredCount}/{examQuestions.length})
            </span>
          }
          placement="bottom"
          height="74vh"
          open={mobileSheetOpen}
          onClose={() => setMobileSheetOpen(false)}
          styles={{
            header: { background: "#FFFFFF", borderBottom: "1px solid #E7ECF2" },
            body: { background: "#FFFFFF", padding: 16 },
          }}
        >
          {answerSheetContent}
        </Drawer>

        {/* Controlled Submit Confirmation Modal (100% Reliable in React 19) */}
        <Modal
          open={submitModalOpen}
          onCancel={() => setSubmitModalOpen(false)}
          centered
          width={440}
          title={
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#0F172A" }}>
              <FileDoneOutlined style={{ color: "#143D60" }} />
              <span>Xác nhận nộp bài thi thử</span>
            </div>
          }
          footer={
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
              {unansweredCount > 0 && (
                <Button icon={<ExclamationCircleOutlined />} onClick={jumpToFirstUnanswered}>
                  Về câu chưa làm
                </Button>
              )}
              <Button icon={<EditOutlined />} onClick={() => setSubmitModalOpen(false)}>
                Tiếp tục làm
              </Button>
              <Button type="primary" icon={<FileDoneOutlined />} onClick={executeSubmit}>
                Xác nhận nộp bài
              </Button>
            </div>
          }
        >
          <div style={{ padding: "8px 0 4px" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E7ECF2",
                  borderRadius: 4,
                  padding: "10px 12px",
                }}
              >
                <div style={{ fontSize: 12, color: "#64748B" }}>Đã trả lời</div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: 18, fontWeight: 700, color: "#143D60" }}
                >
                  {answeredCount} / {examQuestions.length} câu
                </div>
              </div>
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E7ECF2",
                  borderRadius: 4,
                  padding: "10px 12px",
                }}
              >
                <div style={{ fontSize: 12, color: "#64748B" }}>Thời gian còn lại</div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: 18, fontWeight: 700, color: "#0F172A" }}
                >
                  {formatTimer(secondsLeft)}
                </div>
              </div>
            </div>

            {unansweredCount > 0 ? (
              <div className="yn-feedback-box is-wrong" style={{ marginTop: 0 }}>
                <div className="yn-feedback-title">
                  <ExclamationCircleOutlined />
                  <span>Còn {unansweredCount} câu chưa chọn đáp án</span>
                </div>
                <div className="yn-feedback-body">
                  Các câu bỏ trống sẽ bị tính là chưa đúng. Bạn vẫn muốn xác nhận nộp bài ngay?
                </div>
              </div>
            ) : (
              <div className="yn-feedback-box is-correct" style={{ marginTop: 0 }}>
                <div className="yn-feedback-title">
                  <CheckCircleFilled />
                  <span>Bạn đã trả lời đủ {examQuestions.length} câu hỏi</span>
                </div>
                <div className="yn-feedback-body">
                  Nhấn <strong>Xác nhận nộp bài</strong> để chấm điểm và xem đáp án chi tiết.
                </div>
              </div>
            )}
          </div>
        </Modal>

        {/* Controlled Exit Confirmation Modal */}
        <Modal
          open={exitModalOpen}
          onCancel={() => setExitModalOpen(false)}
          centered
          width={400}
          title={<span style={{ color: "#0F172A" }}>Thoát bài thi thử?</span>}
          footer={
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button icon={<ArrowLeftOutlined />} onClick={() => setExitModalOpen(false)}>
                Ở lại làm tiếp
              </Button>
              <Button
                danger
                type="primary"
                icon={<LogoutOutlined />}
                onClick={() => {
                  setExitModalOpen(false);
                  setPhase("setup");
                }}
              >
                Thoát bài thi
              </Button>
            </div>
          }
        >
          <p style={{ margin: "6px 0", color: "#334155", fontSize: 14 }}>
            Kết quả bài thi hiện tại chưa được nộp sẽ không được lưu. Bạn có chắc chắn muốn thoát?
          </p>
        </Modal>
      </div>
    );
  }

  // =========================================================
  // PHASE 3: RESULT & REVIEW
  // =========================================================
  const passed = (resultStats?.score10 ?? 0) >= 5;
  const wrongAndSkipped = (resultStats?.wrong ?? 0) + (resultStats?.skipped ?? 0);
  const reviewList =
    reviewFilter === "wrong"
      ? examQuestions.filter((q) => answers[q.id] !== q.answer)
      : examQuestions;

  return (
    <div className="yn-container" style={{ maxWidth: 920 }}>
      <div className="yn-panel" style={{ padding: "20px 22px", marginBottom: 18 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={15}>
            <Tag color={passed ? "success" : "error"} style={{ fontWeight: 700, marginBottom: 8 }}>
              {passed ? "ĐẠT YÊU CẦU" : "CẦN ÔN TẬP THÊM"}
            </Tag>
            <h1 className="yn-page-title" style={{ marginBottom: 4 }}>
              Kết quả thi thử — {subject.shortName}
            </h1>
            <p className="yn-page-subtitle" style={{ marginBottom: 16 }}>
              Thời gian làm bài: <strong className="tabular-nums">{formatTimer(durationUsed)}</strong>{" "}
              · Các câu làm sai đã được lưu vào mục <strong>Câu sai</strong> để ôn tập lại.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button type="primary" icon={<RedoOutlined />} onClick={() => setPhase("setup")}>
                Thi đề mới
              </Button>
              {(resultStats?.wrong ?? 0) > 0 && (
                <Button danger icon={<ExclamationCircleOutlined />} onClick={onReviewWrong}>
                  Ôn ngay câu sai ({resultStats?.wrong})
                </Button>
              )}
              <Button icon={<BookOutlined />} onClick={onBackToStudy}>
                Quay lại luyện tập
              </Button>
            </div>
          </Col>

          <Col xs={24} md={9}>
            <div
              style={{
                background: "#F8FAFC",
                border: "1px solid #E7ECF2",
                borderRadius: 4,
                padding: 16,
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 12.5, color: "#64748B" }}>Điểm hệ 10</div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: 34,
                  fontWeight: 700,
                  color: passed ? "#15803D" : "#B91C1C",
                  lineHeight: 1.2,
                  margin: "4px 0 8px",
                }}
              >
                {resultStats?.score10.toFixed(1)}
              </div>
              <div
                className="tabular-nums"
                style={{ display: "flex", justifyContent: "center", gap: 12, fontSize: 12.5 }}
              >
                <span style={{ color: "#15803D", fontWeight: 600 }}>
                  Đúng: {resultStats?.correct}
                </span>
                <span style={{ color: "#B91C1C", fontWeight: 600 }}>
                  Sai: {resultStats?.wrong}
                </span>
                <span style={{ color: "#64748B" }}>Trống: {resultStats?.skipped}</span>
              </div>
            </div>
          </Col>
        </Row>

        {/* Chapter Breakdown inside Result */}
        {resultStats && resultStats.chapters.length > 1 && (
          <div style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid #E7ECF2" }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 10 }}>
              Phân tích kết quả theo chuyên đề
            </div>
            <Row gutter={[10, 8]}>
              {resultStats.chapters.map((ch) => (
                <Col xs={24} sm={12} key={ch.chapter}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      fontSize: 12.5,
                      padding: "6px 10px",
                      background: "#F8FAFC",
                      border: "1px solid #E7ECF2",
                      borderRadius: 3,
                    }}
                  >
                    <span
                      style={{
                        color: "#334155",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {ch.chapter}
                    </span>
                    <span
                      className="tabular-nums"
                      style={{
                        fontWeight: 700,
                        color: ch.pct >= 70 ? "#15803D" : ch.pct >= 50 ? "#B45309" : "#B91C1C",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {ch.correct}/{ch.total} ({ch.pct}%)
                    </span>
                  </div>
                </Col>
              ))}
            </Row>
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <h2 className="yn-section-heading" style={{ margin: 0 }}>
          Chi tiết bài làm ({reviewList.length} câu)
        </h2>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            type="button"
            className={`yn-filter-tab ${reviewFilter === "all" ? "is-active" : ""}`}
            onClick={() => setReviewFilter("all")}
          >
            <UnorderedListOutlined />
            <span>Tất cả ({examQuestions.length})</span>
          </button>
          <button
            type="button"
            className={`yn-filter-tab ${reviewFilter === "wrong" ? "is-active" : ""}`}
            onClick={() => setReviewFilter("wrong")}
          >
            <ExclamationCircleOutlined />
            <span>Sai / Trống ({wrongAndSkipped})</span>
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {reviewList.map((q, idx) => {
          const picked = answers[q.id];
          const isRight = picked === q.answer;
          const optKeys = (["A", "B", "C", "D"] as OptionKey[]).filter((k) =>
            Boolean(q.options[k])
          );
          return (
            <div key={q.id} className="yn-panel" style={{ padding: "16px 18px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 8,
                  flexWrap: "wrap",
                }}
              >
                <Tag color={isRight ? "success" : "error"} style={{ margin: 0, fontWeight: 600 }}>
                  Câu {idx + 1} (Mã #{q.number}) · {isRight ? "Đúng" : picked ? "Sai" : "Bỏ trống"}
                </Tag>
                <span style={{ fontSize: 12, color: "#64748B" }}>{q.chapter}</span>
              </div>
              <div style={{ fontWeight: 600, fontSize: 15, color: "#0F172A", marginBottom: 10 }}>
                {q.question}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {optKeys.map((k) => {
                  const isAns = k === q.answer;
                  const isSel = k === picked;
                  return (
                    <div
                      key={k}
                      style={{
                        padding: "8px 10px",
                        borderRadius: 3,
                        fontSize: 13.5,
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        background: isAns
                          ? "#F0FDF4"
                          : isSel && !isAns
                          ? "#FEF2F2"
                          : "#F8FAFC",
                        border: `1px solid ${
                          isAns ? "#86EFAC" : isSel && !isAns ? "#FCA5A5" : "#E7ECF2"
                        }`,
                        color: isAns ? "#14532D" : isSel && !isAns ? "#7F1D1D" : "#334155",
                      }}
                    >
                      <strong>{k}.</strong>
                      <span style={{ flex: 1 }}>{q.options[k]}</span>
                      {isAns && <CheckCircleFilled style={{ color: "#15803D" }} />}
                      {isSel && !isAns && <CloseCircleFilled style={{ color: "#B91C1C" }} />}
                    </div>
                  );
                })}
              </div>
              <div className="yn-feedback-box is-neutral" style={{ marginTop: 10 }}>
                <div className="yn-feedback-body">{q.explanation}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
