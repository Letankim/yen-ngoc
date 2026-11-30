"use client";

import React, { useMemo, useState } from "react";
import { Button, Col, Empty, Row, Tag } from "antd";
import {
  ArrowLeftOutlined,
  BookOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CloseCircleFilled,
  ExclamationCircleOutlined,
  RedoOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { ALL_QUESTIONS_BY_SUBJECT } from "@/data/subjects";
import type { ExamRecord, OptionKey, Question, SubjectId } from "@/types/quiz";

interface ExamReviewViewProps {
  record: ExamRecord;
  onBack: () => void;
  onRetakeExam: (subjectId: SubjectId) => void;
  onReviewWrong: (subjectId: SubjectId) => void;
}

export default function ExamReviewView({
  record,
  onBack,
  onRetakeExam,
  onReviewWrong,
}: ExamReviewViewProps) {
  const [reviewFilter, setReviewFilter] = useState<"all" | "wrong">("all");

  const questions = useMemo<Question[]>(() => {
    if (!record.questionIds || record.questionIds.length === 0) return [];
    const pool = ALL_QUESTIONS_BY_SUBJECT[record.subjectId] ?? [];
    const byId = new Map(pool.map((q) => [q.id, q]));
    return record.questionIds
      .map((id) => byId.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [record]);

  const answers = record.answers ?? {};

  const stats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    const byChapter = new Map<string, { total: number; correct: number }>();

    for (const q of questions) {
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

    return {
      correct: questions.length > 0 ? correct : record.correctCount,
      wrong: questions.length > 0 ? wrong : Math.max(0, record.totalQuestions - record.correctCount),
      skipped,
      chapters: Array.from(byChapter.entries()).map(([chapter, v]) => ({
        chapter,
        ...v,
        pct: Math.round((v.correct / v.total) * 100),
      })),
    };
  }, [questions, answers, record]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}p ${s.toString().padStart(2, "0")}s`;
  };

  const formatDateTime = (ts: number) => {
    try {
      return new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(ts));
    } catch {
      return "";
    }
  };

  const passed = record.score10 >= 5;
  const wrongAndSkipped = stats.wrong + stats.skipped;
  const reviewList =
    reviewFilter === "wrong"
      ? questions.filter((q) => answers[q.id] !== q.answer)
      : questions;

  return (
    <div className="yn-container" style={{ maxWidth: 920 }}>
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={onBack}
        style={{ marginBottom: 12 }}
      >
        Quay lại tổng quan
      </Button>

      <div className="yn-panel" style={{ padding: "20px 22px", marginBottom: 18 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={15}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
              <Tag color={passed ? "success" : "error"} style={{ fontWeight: 700, margin: 0 }}>
                {passed ? "ĐẠT YÊU CẦU" : "CẦN ÔN TẬP THÊM"}
              </Tag>
              <span style={{ fontSize: 12.5, color: "#64748B" }}>
                <ClockCircleOutlined style={{ marginRight: 4 }} />
                {formatDateTime(record.completedAt)}
              </span>
            </div>
            <h1 className="yn-page-title" style={{ marginBottom: 4 }}>
              Xem lại bài thi — {record.subjectName}
            </h1>
            <p className="yn-page-subtitle" style={{ marginBottom: 16 }}>
              Thời gian làm bài: <strong className="tabular-nums">{formatTimer(record.durationSeconds)}</strong>{" "}
              · Tổng số câu: <strong className="tabular-nums">{record.totalQuestions}</strong>
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button
                type="primary"
                icon={<RedoOutlined />}
                onClick={() => onRetakeExam(record.subjectId)}
              >
                Thi đề mới
              </Button>
              {stats.wrong > 0 && (
                <Button
                  danger
                  icon={<ExclamationCircleOutlined />}
                  onClick={() => onReviewWrong(record.subjectId)}
                >
                  Ôn câu sai môn này
                </Button>
              )}
              <Button icon={<BookOutlined />} onClick={onBack}>
                Về trang tổng quan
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
                {record.score10.toFixed(1)}
              </div>
              <div
                className="tabular-nums"
                style={{ display: "flex", justifyContent: "center", gap: 12, fontSize: 12.5 }}
              >
                <span style={{ color: "#15803D", fontWeight: 600 }}>Đúng: {stats.correct}</span>
                <span style={{ color: "#B91C1C", fontWeight: 600 }}>Sai: {stats.wrong}</span>
                {questions.length > 0 && (
                  <span style={{ color: "#64748B" }}>Trống: {stats.skipped}</span>
                )}
              </div>
            </div>
          </Col>
        </Row>

        {stats.chapters.length > 1 && (
          <div style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid #E7ECF2" }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 10 }}>
              Phân tích kết quả theo chuyên đề
            </div>
            <Row gutter={[10, 8]}>
              {stats.chapters.map((ch) => (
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

      {questions.length === 0 ? (
        <div className="yn-panel" style={{ padding: "36px 20px", textAlign: "center" }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <span style={{ color: "#475569", fontSize: 13.5 }}>
                Bài thi này được lưu trước khi bật tính năng lưu chi tiết từng câu. Các bài thi mới
                từ bây giờ sẽ hiển thị đầy đủ từng câu đã chọn và đáp án.
              </span>
            }
          >
            <Button
              type="primary"
              icon={<RedoOutlined />}
              onClick={() => onRetakeExam(record.subjectId)}
            >
              Làm bài thi mới
            </Button>
          </Empty>
        </div>
      ) : (
        <>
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
                <span>Tất cả ({questions.length})</span>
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
                      Câu {idx + 1} (Mã #{q.number}) ·{" "}
                      {isRight ? "Đúng" : picked ? "Sai" : "Bỏ trống"}
                    </Tag>
                    <span style={{ fontSize: 12, color: "#64748B" }}>{q.chapter}</span>
                  </div>
                  <div
                    style={{ fontWeight: 600, fontSize: 15, color: "#0F172A", marginBottom: 10 }}
                  >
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
        </>
      )}
    </div>
  );
}
