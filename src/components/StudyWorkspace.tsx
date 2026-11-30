"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  App as AntdApp,
  Button,
  Col,
  Drawer,
  Empty,
  Input,
  Popconfirm,
  Progress,
  Row,
  Select,
  Switch,
  Tag,
  Tooltip,
} from "antd";
import {
  AppstoreOutlined,
  CheckCircleFilled,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleFilled,
  DeleteOutlined,
  ExclamationCircleOutlined,
  FileDoneOutlined,
  LeftOutlined,
  RedoOutlined,
  ReloadOutlined,
  RightOutlined,
  SearchOutlined,
  StarFilled,
  StarOutlined,
  SwapOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { ALL_QUESTIONS_BY_SUBJECT, SUBJECT_MAP } from "@/data/subjects";
import { computeStats } from "@/lib/storage";
import type {
  FilterStatus,
  OptionKey,
  ProgressStore,
  Question,
  SubjectId,
} from "@/types/quiz";

interface StudyWorkspaceProps {
  subjectId: SubjectId;
  store: ProgressStore;
  initialStatus?: FilterStatus;
  initialChapter?: string;
  onRecordAnswer: (question: Question, selected: OptionKey) => void;
  onToggleBookmark: (questionId: string) => void;
  onClearQuestionAttempt: (questionId: string) => void;
  onResetSubject: (subjectId: SubjectId) => void;
  onSwitchToExam: () => void;
}

export default function StudyWorkspace({
  subjectId,
  store,
  initialStatus = "all",
  initialChapter = "ALL",
  onRecordAnswer,
  onToggleBookmark,
  onClearQuestionAttempt,
  onResetSubject,
  onSwitchToExam,
}: StudyWorkspaceProps) {
  const { message } = AntdApp.useApp();
  const subject = SUBJECT_MAP[subjectId];
  const allQuestions = ALL_QUESTIONS_BY_SUBJECT[subjectId];

  const [statusFilter, setStatusFilter] = useState<FilterStatus>(initialStatus);
  const [chapterFilter, setChapterFilter] = useState<string>(initialChapter);
  const [searchText, setSearchText] = useState("");
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);
  const [autoNext, setAutoNext] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mobileGridOpen, setMobileGridOpen] = useState(false);
  const [sessionSelected, setSessionSelected] = useState<
    Record<string, OptionKey | undefined>
  >({});

  useEffect(() => {
    setStatusFilter(initialStatus);
    setChapterFilter(initialChapter);
    setSearchText("");
    setShuffledOrder(null);
    setCurrentIndex(0);
    setSessionSelected({});
  }, [subjectId, initialStatus, initialChapter]);

  const subjectStats = useMemo(
    () => computeStats(allQuestions, store.questions),
    [allQuestions, store.questions]
  );

  const filteredQuestions = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    let list = allQuestions.filter((q) => {
      if (chapterFilter !== "ALL" && q.chapter !== chapterFilter) return false;
      const p = store.questions[q.id];
      if (statusFilter === "unlearned" && p && p.attempts > 0 && !sessionSelected[q.id]) return false;
      if (statusFilter === "learned" && (!p || p.attempts === 0)) return false;
      if (statusFilter === "wrong" && (!p || p.lastIsCorrect !== false) && !sessionSelected[q.id]) return false;
      if (statusFilter === "bookmarked" && (!p || !p.bookmarked)) return false;

      if (query) {
        const matchNum = `câu ${q.number}`.includes(query) || String(q.number) === query;
        const matchQ = q.question.toLowerCase().includes(query);
        const matchOpt = Object.values(q.options).some((v) =>
          v?.toLowerCase().includes(query)
        );
        if (!matchNum && !matchQ && !matchOpt) return false;
      }
      return true;
    });

    if (shuffledOrder) {
      const orderMap = new Map(shuffledOrder.map((id, idx) => [id, idx]));
      list = [...list].sort(
        (a, b) => (orderMap.get(a.id) ?? 9999) - (orderMap.get(b.id) ?? 9999)
      );
    }
    return list;
  }, [allQuestions, chapterFilter, statusFilter, searchText, store.questions, shuffledOrder, sessionSelected]);

  const safeIndex =
    filteredQuestions.length === 0
      ? 0
      : Math.min(currentIndex, filteredQuestions.length - 1);

  const currentQuestion = filteredQuestions[safeIndex] ?? null;
  const currentProgress = currentQuestion ? store.questions[currentQuestion.id] : undefined;

  const hasSessionOverride = currentQuestion
    ? Object.prototype.hasOwnProperty.call(sessionSelected, currentQuestion.id)
    : false;
  const activeSelected: OptionKey | undefined = currentQuestion
    ? hasSessionOverride
      ? sessionSelected[currentQuestion.id]
      : currentProgress?.lastSelected
    : undefined;

  const handleSelectOption = useCallback(
    (opt: OptionKey) => {
      if (!currentQuestion || activeSelected) return;
      setSessionSelected((prev) => ({ ...prev, [currentQuestion.id]: opt }));
      onRecordAnswer(currentQuestion, opt);
      if (autoNext && opt === currentQuestion.answer && safeIndex < filteredQuestions.length - 1) {
        window.setTimeout(() => {
          setCurrentIndex((i) => Math.min(i + 1, filteredQuestions.length - 1));
        }, 700);
      }
    },
    [currentQuestion, activeSelected, onRecordAnswer, autoNext, safeIndex, filteredQuestions.length]
  );

  const handleRetryCurrent = useCallback(() => {
    if (!currentQuestion) return;
    setSessionSelected((prev) => ({ ...prev, [currentQuestion.id]: undefined }));
    onClearQuestionAttempt(currentQuestion.id);
  }, [currentQuestion, onClearQuestionAttempt]);

  const handleShuffle = () => {
    if (shuffledOrder) {
      setShuffledOrder(null);
      setCurrentIndex(0);
      message.info("Đã về thứ tự câu hỏi ban đầu");
      return;
    }
    const ids = allQuestions.map((q) => q.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
    setCurrentIndex(0);
    message.success("Đã xáo trộn thứ tự câu hỏi");
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!currentQuestion) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentIndex((i) => Math.min(i + 1, filteredQuestions.length - 1));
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
  }, [currentQuestion, activeSelected, filteredQuestions.length, handleSelectOption]);

  const optionKeys = currentQuestion
    ? (["A", "B", "C", "D"] as OptionKey[]).filter((k) => Boolean(currentQuestion.options[k]))
    : [];

  const statusTabs: Array<{
    value: FilterStatus;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    { value: "all", label: "Tất cả", count: subjectStats.total, icon: <UnorderedListOutlined /> },
    { value: "unlearned", label: "Chưa học", count: subjectStats.unlearned, icon: <ClockCircleOutlined /> },
    { value: "learned", label: "Đã học", count: subjectStats.learned, icon: <CheckCircleOutlined /> },
    { value: "wrong", label: "Câu sai", count: subjectStats.wrong, icon: <ExclamationCircleOutlined /> },
    { value: "bookmarked", label: "Đánh dấu", count: subjectStats.bookmarked, icon: <StarOutlined /> },
  ];

  const navigatorContent = (
    <div>
      <div style={{ marginBottom: 14 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 12.5,
            marginBottom: 6,
          }}
        >
          <span style={{ fontWeight: 600, color: "#0F172A" }}>Tiến độ môn học</span>
          <span className="tabular-nums" style={{ color: "#475569", fontWeight: 600 }}>
            {subjectStats.learned}/{subjectStats.total} ({subjectStats.completion}%)
          </span>
        </div>
        <Progress
          percent={subjectStats.completion}
          size="small"
          strokeColor={subject.accentColor}
          trailColor="#E2E8F0"
          showInfo={false}
          style={{ margin: 0 }}
        />
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            marginTop: 8,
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
                borderRadius: 1,
                background: "#15803D",
                marginRight: 4,
              }}
            />
            Đúng: <strong className="tabular-nums">{subjectStats.mastered}</strong>
          </span>
          <span>
            <span
              style={{
                display: "inline-block",
                width: 8,
                height: 8,
                borderRadius: 1,
                background: "#B91C1C",
                marginRight: 4,
              }}
            />
            Sai: <strong className="tabular-nums">{subjectStats.wrong}</strong>
          </span>
          <span>
            <span
              style={{
                display: "inline-block",
                width: 8,
                height: 8,
                borderRadius: 1,
                background: "#D97706",
                marginRight: 4,
              }}
            />
            Đánh dấu: <strong className="tabular-nums">{subjectStats.bookmarked}</strong>
          </span>
        </div>
      </div>

      <div style={{ maxHeight: 420, overflowY: "auto", paddingRight: 4 }}>
        <div className="yn-nav-grid">
          {filteredQuestions.map((q, idx) => {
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
                title={`Câu ${q.number}`}
              >
                {q.number}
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
      {/* Compact Subject Bar */}
      <div className="yn-panel yn-study-header">
        <div className="yn-study-title-row">
          <Tag
            style={{
              margin: 0,
              background: subject.badgeBg,
              color: subject.accentColor,
              border: "none",
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {subject.code}
          </Tag>
          <h1 className="yn-study-title">{subject.name}</h1>
        </div>

        <div className="yn-study-actions" style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <Button
            icon={<FileDoneOutlined />}
            type="primary"
            style={{ background: subject.accentColor, borderColor: subject.accentColor }}
            onClick={onSwitchToExam}
          >
            Thi thử
          </Button>
          <Button
            icon={<SwapOutlined />}
            type={shuffledOrder ? "primary" : "default"}
            ghost={Boolean(shuffledOrder)}
            onClick={handleShuffle}
          >
            {shuffledOrder ? "Bỏ trộn" : "Trộn đề"}
          </Button>
          <Popconfirm
            title="Đặt lại tiến độ môn này?"
            description="Toàn bộ kết quả làm bài và đánh dấu của môn này sẽ được xóa."
            okText="Xác nhận"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
            onConfirm={() => {
              onResetSubject(subjectId);
              setSessionSelected({});
              setCurrentIndex(0);
              message.success("Đã đặt lại tiến độ môn " + subject.shortName);
            }}
          >
            <Button icon={<DeleteOutlined />} danger>
              Đặt lại
            </Button>
          </Popconfirm>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        className="yn-panel"
        style={{
          padding: "12px 14px",
          marginBottom: 16,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div className="yn-filter-tabs" role="tablist">
            {statusTabs.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`yn-filter-tab ${active ? "is-active" : ""}`}
                  onClick={() => {
                    setStatusFilter(tab.value);
                    setCurrentIndex(0);
                  }}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  <span className="yn-tab-count tabular-nums">({tab.count})</span>
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 12.5,
              color: "#475569",
              whiteSpace: "nowrap",
            }}
          >
            <span>Tự chuyển câu khi đúng</span>
            <Switch size="small" checked={autoNext} onChange={setAutoNext} />
          </div>
        </div>

        <Row gutter={[10, 10]}>
          <Col xs={24} md={14}>
            <Select
              value={chapterFilter}
              onChange={(val) => {
                setChapterFilter(val);
                setCurrentIndex(0);
              }}
              style={{ width: "100%" }}
              options={[
                { label: `Tất cả chuyên đề (${subject.chapters.length})`, value: "ALL" },
                ...subject.chapters.map((ch) => ({ label: ch, value: ch })),
              ]}
            />
          </Col>
          <Col xs={24} md={10}>
            <Input
              allowClear
              prefix={<SearchOutlined style={{ color: "#94A3B8" }} />}
              placeholder="Tìm từ khóa hoặc số câu..."
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setCurrentIndex(0);
              }}
            />
          </Col>
        </Row>
      </div>

      {/* Main Content Grid */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          {!currentQuestion ? (
            <div className="yn-panel" style={{ padding: "44px 20px", textAlign: "center" }}>
              <Empty
                description={
                  <span style={{ color: "#475569", fontSize: 13.5 }}>
                    Không có câu hỏi nào phù hợp bộ lọc hiện tại.
                  </span>
                }
              >
                <Button
                  type="primary"
                  icon={<ReloadOutlined />}
                  onClick={() => {
                    setStatusFilter("all");
                    setChapterFilter("ALL");
                    setSearchText("");
                  }}
                >
                  Xem tất cả câu hỏi
                </Button>
              </Empty>
            </div>
          ) : (
            <div className="yn-panel" style={{ padding: "18px 20px" }}>
              {/* Question Top Metadata */}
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
                      background: "#143D60",
                      color: "#FFFFFF",
                      border: "none",
                      fontWeight: 700,
                      fontSize: 12.5,
                      padding: "1px 8px",
                    }}
                    className="tabular-nums"
                  >
                    Câu {currentQuestion.number}
                  </Tag>
                  <Tag
                    style={{
                      margin: 0,
                      background: "#F1F5F9",
                      color: "#334155",
                      border: "none",
                      fontSize: 12,
                    }}
                  >
                    {currentQuestion.type === "true_false" ? "Đúng / Sai" : "Trắc nghiệm"}
                  </Tag>
                  {currentProgress?.lastIsCorrect === true && (
                    <Tag color="success" style={{ margin: 0, fontSize: 12 }}>
                      Đã thuộc
                    </Tag>
                  )}
                  {currentProgress?.lastIsCorrect === false && (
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
                    {safeIndex + 1}/{filteredQuestions.length}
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

              {/* Chapter label */}
              <div style={{ fontSize: 12, color: "#64748B", fontWeight: 500, marginBottom: 6 }}>
                {currentQuestion.chapter}
              </div>

              {/* Question Stem */}
              <div className="yn-question-stem">{currentQuestion.question}</div>

              {/* Options */}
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

              {/* High-Contrast Enterprise Feedback Box */}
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
                        <span>Chính xác</span>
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

              {/* Bottom Navigation */}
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
                    disabled={safeIndex >= filteredQuestions.length - 1}
                    onClick={() =>
                      setCurrentIndex((i) => Math.min(filteredQuestions.length - 1, i + 1))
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
                    Bảng câu ({filteredQuestions.length})
                  </Button>
                  {activeSelected && (
                    <Button icon={<RedoOutlined />} onClick={handleRetryCurrent}>
                      Làm lại câu này
                    </Button>
                  )}
                </div>
              </div>

              <div
                className="yn-kbd-hint"
                style={{ marginTop: 10, fontSize: 11.5, color: "#94A3B8", textAlign: "right" }}
              >
                Phím tắt: <strong>A / B / C / D</strong> (hoặc 1–4) chọn đáp án ·{" "}
                <strong>← / →</strong> chuyển câu
              </div>
            </div>
          )}
        </Col>

        {/* Desktop Navigator Sidebar */}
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
              Bảng câu hỏi ({filteredQuestions.length})
            </div>
            <div style={{ padding: 14 }}>{navigatorContent}</div>
          </div>
        </Col>
      </Row>

      <Drawer
        title={
          <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>
            Bảng câu hỏi ({filteredQuestions.length})
          </span>
        }
        placement="bottom"
        height="72vh"
        open={mobileGridOpen}
        onClose={() => setMobileGridOpen(false)}
        styles={{
          header: {
            background: "#FFFFFF",
            borderBottom: "1px solid #E7ECF2",
          },
          body: {
            background: "#FFFFFF",
            padding: 16,
          },
        }}
      >
        {navigatorContent}
      </Drawer>
    </div>
  );
}
