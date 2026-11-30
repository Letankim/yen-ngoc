"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Modal,
  Progress,
  Radio,
  Row,
  Select,
  Space,
  Tag,
  Typography,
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

const { Title, Text } = Typography;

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

  // Reset setup defaults when subject changes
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

  // Countdown timer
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
      <div className="yn-container" style={{ maxWidth: 760 }}>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={onBackToStudy}
          style={{ marginBottom: 12, paddingLeft: 0, color: "#486581" }}
        >
          Quay lại luyện tập
        </Button>

        <Card className="yn-card" styles={{ body: { padding: 28 } }}>
          <Space size={10} style={{ marginBottom: 8 }}>
            <Tag
              style={{
                background: subject.badgeBg,
                color: subject.accentColor,
                border: "none",
                fontWeight: 700,
              }}
            >
              CHẾ ĐỘ THI THỬ
            </Tag>
          </Space>
          <Title level={3} style={{ margin: "0 0 6px", color: "#102A43" }}>
            Thiết lập đề thi thử
          </Title>
          <Text style={{ color: "#486581", display: "block", marginBottom: 24 }}>
            Đề thi được trộn ngẫu nhiên từ ngân hàng câu hỏi. Các câu làm sai sau khi nộp bài sẽ tự
            động lưu vào mục <strong>Câu sai</strong> để Yến Ngọc ôn lại.
          </Text>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div>
              <Text strong style={{ display: "block", marginBottom: 6, color: "#102A43" }}>
                Môn thi
              </Text>
              <Select
                value={subjectId}
                onChange={(val) => onChangeSubject(val as SubjectId)}
                style={{ width: "100%" }}
                size="large"
                options={[
                  { label: "Giải phẫu – Sinh lý (Ngân hàng 250 câu)", value: "gpsl" },
                  { label: "Giáo dục Quốc phòng – An ninh (Ngân hàng 120 câu)", value: "gdqp" },
                ]}
              />
            </div>

            <div>
              <Text strong style={{ display: "block", marginBottom: 8, color: "#102A43" }}>
                Số lượng câu hỏi
              </Text>
              <Radio.Group
                value={questionCount}
                onChange={(e) => setQuestionCount(e.target.value)}
                optionType="button"
                buttonStyle="solid"
              >
                <Radio.Button value={20}>20 câu</Radio.Button>
                <Radio.Button value={40}>40 câu</Radio.Button>
                <Radio.Button value={50}>50 câu</Radio.Button>
                <Radio.Button value={pool.length}>Tất cả ({pool.length} câu)</Radio.Button>
              </Radio.Group>
            </div>

            <div>
              <Text strong style={{ display: "block", marginBottom: 8, color: "#102A43" }}>
                Thời gian làm bài
              </Text>
              <Radio.Group
                value={timeMinutes}
                onChange={(e) => setTimeMinutes(e.target.value)}
                optionType="button"
                buttonStyle="solid"
              >
                <Radio.Button value={15}>15 phút</Radio.Button>
                <Radio.Button value={30}>30 phút</Radio.Button>
                <Radio.Button value={45}>45 phút</Radio.Button>
                <Radio.Button value={60}>60 phút</Radio.Button>
              </Radio.Group>
            </div>

            <div style={{ paddingTop: 8 }}>
              <Button
                type="primary"
                size="large"
                icon={<PlayCircleOutlined />}
                onClick={startExam}
                style={{
                  background: subject.accentColor,
                  borderColor: subject.accentColor,
                  height: 44,
                  paddingInline: 28,
                }}
              >
                Bắt đầu làm bài thi
              </Button>
            </div>
          </div>
        </Card>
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
        {/* Exam Top Status Bar */}
        <div
          className="yn-card"
          style={{
            padding: "14px 20px",
            marginBottom: 18,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <Text strong style={{ fontSize: 15, color: "#102A43", display: "block" }}>
              Thi thử: {subject.name}
            </Text>
            <Text type="secondary" className="tabular-nums" style={{ fontSize: 13 }}>
              Đã trả lời {answeredCount}/{examQuestions.length} câu
            </Text>
          </div>

          <Space size={12}>
            <Tag
              icon={<ClockCircleOutlined />}
              color={isLowTime ? "error" : "processing"}
              className="tabular-nums"
              style={{
                margin: 0,
                fontSize: 15,
                fontWeight: 700,
                padding: "5px 12px",
                borderRadius: 8,
              }}
            >
              {formatTimer(secondsLeft)}
            </Tag>
            <Button type="primary" icon={<FileDoneOutlined />} onClick={handleConfirmSubmit}>
              Nộp bài
            </Button>
          </Space>
        </div>

        <Row gutter={[20, 20]}>
          <Col xs={24} lg={16}>
            <Card className="yn-card" styles={{ body: { padding: "22px 24px" } }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 14,
                  paddingBottom: 12,
                  borderBottom: "1px solid #EDF1F7",
                }}
              >
                <Tag
                  style={{
                    background: "#0F3D5E",
                    color: "#FFF",
                    border: "none",
                    fontWeight: 700,
                    margin: 0,
                  }}
                  className="tabular-nums"
                >
                  Câu {activeIdx + 1} / {examQuestions.length}
                </Tag>
                <Text type="secondary" style={{ fontSize: 12.5 }}>
                  {q.chapter}
                </Text>
              </div>

              <div
                style={{
                  fontSize: 17.5,
                  fontWeight: 600,
                  color: "#102A43",
                  lineHeight: 1.55,
                  marginBottom: 20,
                }}
              >
                {q.question}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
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
                      <span style={{ flex: 1, paddingTop: 2 }}>{q.options[key]}</span>
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: 22,
                  paddingTop: 16,
                  borderTop: "1px solid #EDF1F7",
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
                  Câu tiếp theo
                </Button>
              </div>
            </Card>
          </Col>

          <Col xs={24} lg={8}>
            <Card
              className="yn-card"
              title={<span style={{ fontWeight: 700 }}>Phiếu trả lời</span>}
              styles={{ body: { padding: 16 } }}
            >
              <Progress
                percent={Math.round((answeredCount / examQuestions.length) * 100)}
                size="small"
                strokeColor="#0F3D5E"
                style={{ marginBottom: 14 }}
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
            </Card>
          </Col>
        </Row>
      </div>
    );
  }

  // Result phase
  const passed = (resultStats?.score10 ?? 0) >= 5;
  const reviewList =
    reviewFilter === "wrong"
      ? examQuestions.filter((q) => answers[q.id] !== q.answer)
      : examQuestions;

  return (
    <div className="yn-container" style={{ maxWidth: 960 }}>
      <Card className="yn-card" styles={{ body: { padding: 28 } }} style={{ marginBottom: 20 }}>
        <Row gutter={[20, 20]} align="middle">
          <Col xs={24} md={15}>
            <Tag color={passed ? "success" : "error"} style={{ fontWeight: 700, marginBottom: 8 }}>
              {passed ? "ĐẠT YÊU CẦU" : "CẦN ÔN TẬP THÊM"}
            </Tag>
            <Title level={3} style={{ margin: "0 0 6px", color: "#102A43" }}>
              Kết quả thi thử — {subject.name}
            </Title>
            <Text style={{ color: "#486581" }}>
              Thời gian hoàn thành: <strong className="tabular-nums">{formatTimer(durationUsed)}</strong>{" "}
              • Các câu làm sai đã được tự động thêm vào danh sách <strong>Câu sai</strong> để ôn
              lại.
            </Text>

            <Space wrap style={{ marginTop: 18 }}>
              <Button type="primary" icon={<RedoOutlined />} onClick={() => setPhase("setup")}>
                Thi đề mới
              </Button>
              <Button onClick={onBackToStudy}>Quay lại luyện tập</Button>
            </Space>
          </Col>

          <Col xs={24} md={9}>
            <div
              style={{
                background: "#F8FAFC",
                border: "1px solid #E3E8EF",
                borderRadius: 12,
                padding: 18,
                textAlign: "center",
              }}
            >
              <Text type="secondary" style={{ fontSize: 13 }}>
                Điểm hệ 10
              </Text>
              <div
                className="tabular-nums"
                style={{
                  fontSize: 38,
                  fontWeight: 700,
                  color: passed ? "#15803D" : "#B91C1C",
                  lineHeight: 1.2,
                  margin: "4px 0 10px",
                }}
              >
                {resultStats?.score10.toFixed(1)}
              </div>
              <Space size={14} className="tabular-nums" style={{ fontSize: 13 }}>
                <span style={{ color: "#15803D", fontWeight: 600 }}>
                  Đúng: {resultStats?.correct}
                </span>
                <span style={{ color: "#B91C1C", fontWeight: 600 }}>
                  Sai: {resultStats?.wrong}
                </span>
                <span style={{ color: "#627D98" }}>Bỏ trống: {resultStats?.skipped}</span>
              </Space>
            </div>
          </Col>
        </Row>
      </Card>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 14,
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <Title level={4} style={{ margin: 0, color: "#102A43" }}>
          Chi tiết bài làm ({reviewList.length} câu)
        </Title>
        <Radio.Group
          value={reviewFilter}
          onChange={(e) => setReviewFilter(e.target.value)}
          optionType="button"
          buttonStyle="solid"
        >
          <Radio.Button value="all">Tất cả ({examQuestions.length})</Radio.Button>
          <Radio.Button value="wrong">
            Câu sai / Chưa làm ({(resultStats?.wrong ?? 0) + (resultStats?.skipped ?? 0)})
          </Radio.Button>
        </Radio.Group>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {reviewList.map((q) => {
          const picked = answers[q.id];
          const isRight = picked === q.answer;
          const optKeys = (["A", "B", "C", "D"] as OptionKey[]).filter((k) =>
            Boolean(q.options[k])
          );
          return (
            <Card key={q.id} className="yn-card" styles={{ body: { padding: "18px 20px" } }}>
              <Space style={{ marginBottom: 8 }}>
                <Tag color={isRight ? "success" : "error"} style={{ margin: 0, fontWeight: 600 }}>
                  Câu {q.number} • {isRight ? "Đúng" : picked ? "Sai" : "Bỏ trống"}
                </Tag>
                <Text type="secondary" style={{ fontSize: 12.5 }}>
                  {q.chapter}
                </Text>
              </Space>
              <div style={{ fontWeight: 600, fontSize: 15.5, color: "#102A43", marginBottom: 12 }}>
                {q.question}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
                {optKeys.map((k) => {
                  const isAns = k === q.answer;
                  const isSel = k === picked;
                  return (
                    <div
                      key={k}
                      style={{
                        padding: "8px 12px",
                        borderRadius: 8,
                        fontSize: 14,
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        background: isAns
                          ? "#F0FDF4"
                          : isSel && !isAns
                          ? "#FEF2F2"
                          : "#F8FAFC",
                        border: `1px solid ${
                          isAns ? "#86EFAC" : isSel && !isAns ? "#FCA5A5" : "#EDF1F7"
                        }`,
                        color: isAns ? "#166534" : isSel && !isAns ? "#991B1B" : "#334E68",
                      }}
                    >
                      <strong>{k}.</strong>
                      <span style={{ flex: 1 }}>{q.options[k]}</span>
                      {isAns && <CheckCircleFilled style={{ color: "#16A34A" }} />}
                      {isSel && !isAns && <CloseCircleFilled style={{ color: "#DC2626" }} />}
                    </div>
                  );
                })}
              </div>
              <Alert
                type="info"
                message={q.explanation}
                style={{ borderRadius: 8, fontSize: 13.5 }}
              />
            </Card>
          );
        })}
      </div>
    </div>
  );
}
