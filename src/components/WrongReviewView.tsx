"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Col, Drawer, Empty, Row, Tag, Tooltip } from "antd";
import {
  AppstoreOutlined,
  ArrowLeftOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  ExclamationCircleOutlined,
  ExperimentOutlined,
  LaptopOutlined,
  LeftOutlined,
  MedicineBoxOutlined,
  RedoOutlined,
  RightOutlined,
  SafetyCertificateOutlined,
  StarFilled,
  StarOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { ALL_QUESTIONS, ALL_QUESTIONS_BY_SUBJECT, SUBJECT_MAP } from "@/data/subjects";
import { computeStats } from "@/lib/storage";
import type { OptionKey, ProgressStore, Question, SubjectId } from "@/types/quiz";

interface WrongReviewViewProps {
  store: ProgressStore;
  onRecordAnswer: (question: Question, selected: OptionKey) => void;
  onToggleBookmark: (questionId: string) => void;
  onBackDashboard: () => void;
}

type SubjectFilter = "all" | SubjectId;

export default function WrongReviewView({
  store,
  onRecordAnswer,
  onToggleBookmark,
  onBackDashboard,
}: WrongReviewViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>("all");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mobileGridOpen, setMobileGridOpen] = useState(false);

  // Snapshot the wrong question IDs when entering or switching subject filter
  // so answering a question correctly does NOT abruptly yank it off-screen mid-feedback.
  const [sessionIds, setSessionIds] = useState<string[]>(() =>
    ALL_QUESTIONS.filter((q) => store.questions[q.id]?.lastIsCorrect === false).map((q) => q.id)
  );

  // Track user's fresh attempt in THIS review session (starts unanswered so they can re-test cleanly!)
  const [sessionAnswers, setSessionAnswers] = useState<Record<string, OptionKey | undefined>>({});

  // Keep snapshot in sync if new wrong questions appear in store while staying on this view
  useEffect(() => {
    const currentWrongIds = ALL_QUESTIONS.filter(
      (q) => store.questions[q.id]?.lastIsCorrect === false
    ).map((q) => q.id);

    setSessionIds((prev) => {
      const merged = [...prev];
      const existing = new Set(prev);
      for (const id of currentWrongIds) {
        if (!existing.has(id)) {
          merged.push(id);
        }
      }
      return merged;
    });
  }, [store.questions]);

  const gpslWrongCount = useMemo(
    () => computeStats(ALL_QUESTIONS_BY_SUBJECT.gpsl, store.questions).wrong,
    [store.questions]
  );
  const gdqpWrongCount = useMemo(
    () => computeStats(ALL_QUESTIONS_BY_SUBJECT.gdqp, store.questions).wrong,
    [store.questions]
  );
  const vskstWrongCount = useMemo(
    () => computeStats(ALL_QUESTIONS_BY_SUBJECT.vskst, store.questions).wrong,
    [store.questions]
  );
  const tinhocWrongCount = useMemo(
    () => computeStats(ALL_QUESTIONS_BY_SUBJECT.tinhoc, store.questions).wrong,
    [store.questions]
  );
  const totalWrongCount =
    gpslWrongCount + gdqpWrongCount + vskstWrongCount + tinhocWrongCount;

  const questionById = useMemo(
    () => new Map(ALL_QUESTIONS.map((q) => [q.id, q])),
    []
  );

  const visibleQuestions = useMemo(() => {
    return sessionIds
      .map((id) => questionById.get(id))
      .filter((q): q is Question => {
        if (!q) return false;
        if (subjectFilter !== "all" && q.subjectId !== subjectFilter) return false;
        // Keep if still wrong in store OR already attempted in this review session
        const stillWrong = store.questions[q.id]?.lastIsCorrect === false;
        const attemptedNow = Boolean(sessionAnswers[q.id]);
        return stillWrong || attemptedNow;
      });
  }, [sessionIds, questionById, subjectFilter, store.questions, sessionAnswers]);

  const safeIndex =
    visibleQuestions.length === 0 ? 0 : Math.min(currentIndex, visibleQuestions.length - 1);
  const currentQuestion = visibleQuestions[safeIndex] ?? null;
  const currentProgress = currentQuestion ? store.questions[currentQuestion.id] : undefined;
  const activeSelected = currentQuestion ? sessionAnswers[currentQuestion.id] : undefined;

  const handleSelectOption = useCallback(
    (opt: OptionKey) => {
      if (!currentQuestion || activeSelected) return;
      setSessionAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }));
      onRecordAnswer(currentQuestion, opt);
    },
    [currentQuestion, activeSelected, onRecordAnswer]
  );

  const handleRetryCurrent = useCallback(() => {
    if (!currentQuestion) return;
    setSessionAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  }, [currentQuestion]);

  const handleSwitchFilter = (next: SubjectFilter) => {
    setSubjectFilter(next);
    setCurrentIndex(0);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!currentQuestion) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentIndex((i) => Math.min(i + 1, visibleQuestions.length - 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentIndex((i) => Math.max(i - 1, 0));
      } else if (!activeSelected) {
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
        if (mapped && currentQuestion.options[mapped]) {
          handleSelectOption(mapped);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentQuestion, activeSelected, visibleQuestions.length, handleSelectOption]);

  const optionKeys = currentQuestion
    ? (["A", "B", "C", "D"] as OptionKey[]).filter((k) => Boolean(currentQuestion.options[k]))
    : [];

  const navigatorContent = (
    <div>
      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 12,
          fontSize: 12,
          color: "#475569",
        }}
      >
        <span>
          <span
            style={{
              display: "inline-block",
              width: 8,
              height: 8,
              background: "#B91C1C",
              marginRight: 4,
            }}
          />
          Còn sai: <strong className="tabular-nums">{totalWrongCount}</strong>
        </span>
        <span>
          <span
            style={{
              display: "inline-block",
              width: 8,
              height: 8,
              background: "#15803D",
              marginRight: 4,
            }}
          />
          Vừa khắc phục:{" "}
          <strong className="tabular-nums">
            {
              visibleQuestions.filter(
                (q) => sessionAnswers[q.id] && sessionAnswers[q.id] === q.answer
              ).length
            }
          </strong>
        </span>
      </div>

      <div style={{ maxHeight: 400, overflowY: "auto", paddingRight: 4 }}>
        <div className="yn-nav-grid">
          {visibleQuestions.map((q, idx) => {
            const p = store.questions[q.id];
            const isActive = idx === safeIndex;
            const stateClass =
              p?.lastIsCorrect === true
                ? "is-correct"
                : p?.lastIsCorrect === false
                ? "is-wrong"
                : "";
            return (
              <button
                key={q.id}
                type="button"
                className={`yn-nav-tile tabular-nums ${stateClass} ${
                  isActive ? "is-active" : ""
                }`}
                onClick={() => {
                  setCurrentIndex(idx);
                  setMobileGridOpen(false);
                }}
                title={`${SUBJECT_MAP[q.subjectId].code} - Câu ${q.number}`}
              >
                {idx + 1}
                {p?.bookmarked && <span className="yn-nav-bookmark-dot" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="yn-container">
      {/* Header Bar */}
      <div className="yn-panel yn-study-header">
        <div className="yn-study-title-row">
          <Tag
            color="error"
            style={{ margin: 0, fontWeight: 700, flexShrink: 0 }}
            icon={<ExclamationCircleOutlined />}
          >
            ÔN CÂU SAI
          </Tag>
          <h1 className="yn-study-title">Tổng hợp câu làm sai ({totalWrongCount})</h1>
        </div>

        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <Button icon={<ArrowLeftOutlined />} onClick={onBackDashboard}>
            Về tổng quan
          </Button>
        </div>
      </div>

      {/* Subject Filter Tabs — Keep BOTH subjects accessible at all times */}
      <div className="yn-panel" style={{ padding: "12px 14px", marginBottom: 16 }}>
        <div className="yn-filter-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={subjectFilter === "all"}
            className={`yn-filter-tab ${subjectFilter === "all" ? "is-active" : ""}`}
            onClick={() => handleSwitchFilter("all")}
          >
            <UnorderedListOutlined />
            <span>Tất cả môn</span>
            <span className="yn-tab-count tabular-nums">({totalWrongCount})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subjectFilter === "gpsl"}
            className={`yn-filter-tab ${subjectFilter === "gpsl" ? "is-active" : ""}`}
            onClick={() => handleSwitchFilter("gpsl")}
          >
            <MedicineBoxOutlined />
            <span>Giải phẫu – SL</span>
            <span className="yn-tab-count tabular-nums">({gpslWrongCount})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subjectFilter === "gdqp"}
            className={`yn-filter-tab ${subjectFilter === "gdqp" ? "is-active" : ""}`}
            onClick={() => handleSwitchFilter("gdqp")}
          >
            <SafetyCertificateOutlined />
            <span>GDQP – An ninh</span>
            <span className="yn-tab-count tabular-nums">({gdqpWrongCount})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subjectFilter === "vskst"}
            className={`yn-filter-tab ${subjectFilter === "vskst" ? "is-active" : ""}`}
            onClick={() => handleSwitchFilter("vskst")}
          >
            <ExperimentOutlined />
            <span>Vi sinh – KST</span>
            <span className="yn-tab-count tabular-nums">({vskstWrongCount})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subjectFilter === "tinhoc"}
            className={`yn-filter-tab ${subjectFilter === "tinhoc" ? "is-active" : ""}`}
            onClick={() => handleSwitchFilter("tinhoc")}
          >
            <LaptopOutlined />
            <span>Tin học</span>
            <span className="yn-tab-count tabular-nums">({tinhocWrongCount})</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          {!currentQuestion ? (
            <div className="yn-panel" style={{ padding: "44px 20px", textAlign: "center" }}>
              <Empty
                description={
                  <span style={{ color: "#475569", fontSize: 13.5 }}>
                    {subjectFilter === "all"
                      ? "Tuyệt vời! Hiện không còn câu làm sai nào cần ôn."
                      : "Môn này hiện không có câu làm sai nào."}
                  </span>
                }
              >
                <Button
                  type="primary"
                  icon={<ArrowLeftOutlined />}
                  onClick={
                    subjectFilter !== "all" && totalWrongCount > 0
                      ? () => handleSwitchFilter("all")
                      : onBackDashboard
                  }
                >
                  {subjectFilter !== "all" && totalWrongCount > 0
                    ? "Xem câu sai các môn khác"
                    : "Quay lại tổng quan"}
                </Button>
              </Empty>
            </div>
          ) : (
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
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <Tag
                    style={{
                      margin: 0,
                      background: SUBJECT_MAP[currentQuestion.subjectId].badgeBg,
                      color: SUBJECT_MAP[currentQuestion.subjectId].accentColor,
                      border: "none",
                      fontWeight: 700,
                      fontSize: 12,
                    }}
                  >
                    {SUBJECT_MAP[currentQuestion.subjectId].shortName}
                  </Tag>
                  <Tag
                    style={{
                      margin: 0,
                      background: "#143D60",
                      color: "#FFFFFF",
                      border: "none",
                      fontWeight: 700,
                      fontSize: 12.5,
                    }}
                    className="tabular-nums"
                  >
                    Câu {currentQuestion.number}
                  </Tag>
                  {currentProgress?.lastIsCorrect === true ? (
                    <Tag color="success" style={{ margin: 0, fontSize: 12 }}>
                      Đã khắc phục
                    </Tag>
                  ) : (
                    <Tag color="error" style={{ margin: 0, fontSize: 12 }}>
                      Cần ôn lại
                    </Tag>
                  )}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  <span
                    className="tabular-nums"
                    style={{ fontSize: 12.5, color: "#64748B", whiteSpace: "nowrap" }}
                  >
                    {safeIndex + 1}/{visibleQuestions.length}
                  </span>
                  <Tooltip
                    title={currentProgress?.bookmarked ? "Bỏ đánh dấu" : "Đánh dấu câu này"}
                  >
                    <Button
                      size="small"
                      icon={
                        currentProgress?.bookmarked ? (
                          <StarFilled style={{ color: "#D97706" }} />
                        ) : (
                          <StarOutlined />
                        )
                      }
                      onClick={() => onToggleBookmark(currentQuestion.id)}
                      style={
                        currentProgress?.bookmarked
                          ? { borderColor: "#F59E0B", color: "#B45309", background: "#FFFBEB" }
                          : undefined
                      }
                    >
                      <span className="yn-hide-xs">
                        {currentProgress?.bookmarked ? "Đã lưu" : "Lưu"}
                      </span>
                    </Button>
                  </Tooltip>
                </div>
              </div>

              <div style={{ fontSize: 12, color: "#64748B", fontWeight: 500, marginBottom: 6 }}>
                {currentQuestion.chapter}
              </div>

              <div className="yn-question-stem">{currentQuestion.question}</div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {optionKeys.map((key) => {
                  const text = currentQuestion.options[key] ?? "";
                  const isAnswered = Boolean(activeSelected);
                  const isCorrectOpt = key === currentQuestion.answer;
                  const isUserPick = key === activeSelected;

                  let stateClass = "";
                  if (isAnswered) {
                    if (isCorrectOpt) stateClass = "is-correct";
                    else if (isUserPick && !isCorrectOpt) stateClass = "is-wrong";
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={isAnswered}
                      className={`yn-option-btn ${stateClass}`}
                      onClick={() => handleSelectOption(key)}
                    >
                      <span className="yn-option-badge">{key}</span>
                      <span style={{ flex: 1, paddingTop: 1 }}>{text}</span>
                      {isAnswered && isCorrectOpt && (
                        <CheckCircleFilled
                          style={{ color: "#15803D", fontSize: 17, marginTop: 3, flexShrink: 0 }}
                        />
                      )}
                      {isAnswered && isUserPick && !isCorrectOpt && (
                        <CloseCircleFilled
                          style={{ color: "#B91C1C", fontSize: 17, marginTop: 3, flexShrink: 0 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {activeSelected && (
                <div
                  className={`yn-feedback-box ${
                    activeSelected === currentQuestion.answer ? "is-correct" : "is-wrong"
                  }`}
                >
                  <div className="yn-feedback-title">
                    {activeSelected === currentQuestion.answer ? (
                      <>
                        <CheckCircleFilled style={{ color: "#15803D" }} />
                        <span>Chính xác! Câu này đã được gỡ khỏi danh sách câu sai.</span>
                      </>
                    ) : (
                      <>
                        <CloseCircleFilled style={{ color: "#B91C1C" }} />
                        <span>Chưa chính xác — Đáp án đúng là {currentQuestion.answer}</span>
                      </>
                    )}
                  </div>
                  <div className="yn-feedback-body">{currentQuestion.explanation}</div>
                </div>
              )}

              <div className="yn-question-footer">
                <div className="yn-footer-primary">
                  <Button
                    icon={<LeftOutlined />}
                    disabled={safeIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  >
                    Câu trước
                  </Button>
                  <Button
                    type="primary"
                    icon={<RightOutlined />}
                    iconPosition="end"
                    disabled={safeIndex >= visibleQuestions.length - 1}
                    onClick={() =>
                      setCurrentIndex((i) => Math.min(visibleQuestions.length - 1, i + 1))
                    }
                  >
                    Tiếp theo
                  </Button>
                </div>

                <div
                  className={`yn-footer-secondary ${
                    !activeSelected ? "yn-footer-secondary-mobile-only" : ""
                  }`}
                >
                  <Button
                    className="yn-mobile-grid-btn"
                    icon={<AppstoreOutlined />}
                    onClick={() => setMobileGridOpen(true)}
                  >
                    Bảng câu ({visibleQuestions.length})
                  </Button>
                  {activeSelected && (
                    <Button icon={<RedoOutlined />} onClick={handleRetryCurrent}>
                      Làm lại câu này
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </Col>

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
              Danh sách câu sai ({visibleQuestions.length})
            </div>
            <div style={{ padding: 14 }}>{navigatorContent}</div>
          </div>
        </Col>
      </Row>

      <Drawer
        title={
          <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>
            Danh sách câu sai ({visibleQuestions.length})
          </span>
        }
        placement="bottom"
        height="72vh"
        open={mobileGridOpen}
        onClose={() => setMobileGridOpen(false)}
        styles={{
          header: { background: "#FFFFFF", borderBottom: "1px solid #E7ECF2" },
          body: { background: "#FFFFFF", padding: 16 },
        }}
      >
        {navigatorContent}
      </Drawer>
    </div>
  );
}
