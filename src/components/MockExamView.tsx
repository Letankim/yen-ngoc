"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Col,
  Modal,
  Progress,
  Radio,
  Row,
  Select,
  Tag,
} from "antd";
import {
  ArrowLeftOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CloseCircleFilled,
  FileDoneOutlined,
  LeftOutlined,
  PlayCircleOutlined,
  RedoOutlined,
  RightOutlined,
} from "@ant-design/icons";
import { ALL_QUESTIONS_BY_SUBJECT, SUBJECT_MAP } from "@/data/subjects";
import type { ExamRecord, OptionKey, Question, SubjectId } from "@/types/quiz";

interface MockExamViewProps {
  subjectId: SubjectId;
  onChangeSubject: (subjectId: SubjectId) => void;
  onSaveExamResult: (
    record: ExamRecord,
    answers: Array<{ question: Question; selected?: OptionKey }>
  ) => void;
  onBackToStudy: () => void;
}

type ExamPhase = "setup" | "running" | "result";

export default function MockExamView({
  subjectId,
  onChangeSubject,
  onSaveExamResult,
  onBackToStudy,
}: MockExamViewProps) {
  const subject = SUBJECT_MAP[subjectId];
  const pool = ALL_QUESTIONS_BY_SUBJECT[subjectId];

  const [phase, setPhase] = useState<ExamPhase>("setup");
  const [questionCount, setQuestionCount] = useState<number>(40);
  const [timeMinutes, setTimeMinutes] = useState<number>(30);
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [activeIdx, setActiveIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [durationUsed, setDurationUsed] = useState(0);
  const [reviewFilter, setReviewFilter] = useState<"all" | "wrong">("all");

  useEffect(() => {
    setPhase("setup");
    setQuestionCount(Math.min(40, pool.length));
  }, [subjectId, pool.length]);

  const finishExam = React.useCallback(
    (questionsList: Question[], answerMap: Record<string, OptionKey>, startTs: number) => {
      const elapsed = Math.max(1, Math.round((Date.now() - startTs) / 1000));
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
      };
      onSaveExamResult(record, payload);
      setPhase("result");
    },
    [subjectId, subject.name, onSaveExamResult]
  );

  useEffect(() => {
    if (phase !== "running") return;
    if (secondsLeft <= 0) {
      finishExam(examQuestions, answers, startedAt);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, secondsLeft, examQuestions, answers, startedAt, finishExam]);

  const startExam = () => {
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const picked = shuffled.slice(0, Math.min(questionCount, pool.length));
    setExamQuestions(picked);
    setAnswers({});
    setActiveIdx(0);
    setSecondsLeft(timeMinutes * 60);
    setStartedAt(Date.now());
    setReviewFilter("all");
    setPhase("running");
  };

  const handleConfirmSubmit = () => {
    const unanswered = examQuestions.length - Object.keys(answers).length;
    Modal.confirm({
      title: "Xác nhận nộp bài thi thử?",
      content:
        unanswered > 0
          ? `Bạn còn ${unanswered} câu chưa chọn đáp án. Bạn vẫn muốn nộp bài ngay?`
          : "Bạn đã hoàn thành toàn bộ câu hỏi. Xác nhận nộp bài và xem kết quả?",
      okText: "Nộp bài",
      cancelText: "Tiếp tục làm",
      onOk: () => finishExam(examQuestions, answers, startedAt),
    });
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const resultStats = useMemo(() => {
    if (phase !== "result" || examQuestions.length === 0) return null;
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    for (const q of examQuestions) {
      const sel = answers[q.id];
      if (!sel) skipped++;
      else if (sel === q.answer) correct++;
      else wrong++;
    }
    const score10 = (correct / examQuestions.length) * 10;
    return { correct, wrong, skipped, score10 };
  }, [phase, examQuestions, answers]);

  if (phase === "setup") {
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
            Câu hỏi được chọn ngẫu nhiên. Sau khi nộp bài, các câu làm sai sẽ tự động lưu vào mục{" "}
            <strong>Câu sai</strong> để ôn tập lại.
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
                options={[
                  { label: "Giải phẫu – Sinh lý (250 câu)", value: "gpsl" },
                  { label: "Giáo dục Quốc phòng – An ninh (120 câu)", value: "gdqp" },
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
                <Radio.Button value={20}>20 câu</Radio.Button>
                <Radio.Button value={40}>40 câu</Radio.Button>
                <Radio.Button value={50}>50 câu</Radio.Button>
                <Radio.Button value={pool.length}>Tất cả ({pool.length})</Radio.Button>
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

  if (phase === "running") {
    const q = examQuestions[activeIdx];
    const optKeys = (["A", "B", "C", "D"] as OptionKey[]).filter((k) => Boolean(q.options[k]));
    const answeredCount = Object.keys(answers).length;
    const isLowTime = secondsLeft < 120;

    return (
      <div className="yn-container">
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
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              className="tabular-nums"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                height: 36,
                padding: "0 12px",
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
            <Button type="primary" icon={<FileDoneOutlined />} onClick={handleConfirmSubmit}>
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
                <span style={{ fontSize: 12, color: "#64748B", textAlign: "right" }}>
                  {q.chapter}
                </span>
              </div>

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

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: 18,
                  paddingTop: 14,
                  borderTop: "1px solid #E7ECF2",
                }}
              >
                <Button
                  icon={<LeftOutlined />}
                  disabled={activeIdx === 0}
                  onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                >
                  Câu trước
                </Button>
                <Button
                  type="primary"
                  icon={<RightOutlined />}
                  iconPosition="end"
                  disabled={activeIdx >= examQuestions.length - 1}
                  onClick={() => setActiveIdx((i) => Math.min(examQuestions.length - 1, i + 1))}
                >
                  Tiếp theo
                </Button>
              </div>
            </div>
          </Col>

          <Col xs={24} lg={8}>
            <div className="yn-panel">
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
              <div style={{ padding: 14 }}>
                <Progress
                  percent={Math.round((answeredCount / examQuestions.length) * 100)}
                  size="small"
                  strokeColor="#143D60"
                  style={{ marginBottom: 12 }}
                />
                <div className="yn-nav-grid">
                  {examQuestions.map((item, idx) => {
                    const isAnswered = Boolean(answers[item.id]);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`yn-nav-tile tabular-nums ${isAnswered ? "is-answered" : ""} ${
                          idx === activeIdx ? "is-active" : ""
                        }`}
                        onClick={() => setActiveIdx(idx)}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Col>
        </Row>
      </div>
    );
  }

  // Result Phase
  const passed = (resultStats?.score10 ?? 0) >= 5;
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
              Thời gian: <strong className="tabular-nums">{formatTimer(durationUsed)}</strong> · Các
              câu sai đã được tự động lưu vào mục <strong>Câu sai</strong>.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button type="primary" icon={<RedoOutlined />} onClick={() => setPhase("setup")}>
                Thi đề mới
              </Button>
              <Button onClick={onBackToStudy}>Quay lại luyện tập</Button>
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
            Tất cả ({examQuestions.length})
          </button>
          <button
            type="button"
            className={`yn-filter-tab ${reviewFilter === "wrong" ? "is-active" : ""}`}
            onClick={() => setReviewFilter("wrong")}
          >
            Sai / Trống ({(resultStats?.wrong ?? 0) + (resultStats?.skipped ?? 0)})
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {reviewList.map((q) => {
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
                  Câu {q.number} · {isRight ? "Đúng" : picked ? "Sai" : "Bỏ trống"}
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
