"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Drawer,
  Empty,
  Input,
  Popconfirm,
  Progress,
  Row,
  Segmented,
  Select,
  Space,
  Switch,
  Tag,
  Tooltip,
  Typography,
  message,
} from "antd";
import {
  AppstoreOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  DeleteOutlined,
  FileDoneOutlined,
  LeftOutlined,
  RedoOutlined,
  RightOutlined,
  SearchOutlined,
  StarFilled,
  StarOutlined,
  SwapOutlined,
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

const { Title, Text } = Typography;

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
  const subject = SUBJECT_MAP[subjectId];
  const allQuestions = ALL_QUESTIONS_BY_SUBJECT[subjectId];

  const [statusFilter, setStatusFilter] = useState<FilterStatus>(initialStatus);
  const [chapterFilter, setChapterFilter] = useState<string>(initialChapter);
  const [searchText, setSearchText] = useState("");
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);
  const [autoNext, setAutoNext] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mobileGridOpen, setMobileGridOpen] = useState(false);
  // Track local selection for the currently active question (allowing instant retry without losing stats)
  const [sessionSelected, setSessionSelected] = useState<Record<string, OptionKey | undefined>>({});

  // Sync incoming initial filters when subject or props change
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
      if (statusFilter === "unlearned" && p && p.attempts > 0) return false;
      if (statusFilter === "learned" && (!p || p.attempts === 0)) return false;
      if (statusFilter === "wrong" && (!p || p.lastIsCorrect !== false)) return false;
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
  }, [allQuestions, chapterFilter, statusFilter, searchText, store.questions, shuffledOrder]);

  // Clamp index if filter shrinks list
  const safeIndex =
    filteredQuestions.length === 0
      ? 0
      : Math.min(currentIndex, filteredQuestions.length - 1);

  const currentQuestion = filteredQuestions[safeIndex] ?? null;
  const currentProgress = currentQuestion ? store.questions[currentQuestion.id] : undefined;

  // Determine whether we currently display feedback for currentQuestion
  // If user clicked "Làm lại câu này", sessionSelected[id] is explicitly undefined while in retry state;
  // otherwise use sessionSelected[id] or stored lastSelected.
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
        }, 750);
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
      message.info("Đã khôi phục thứ tự câu hỏi gốc.");
      return;
    }
    const ids = allQuestions.map((q) => q.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
    setCurrentIndex(0);
    message.success("Đã xáo trộn thứ tự câu hỏi.");
  };

  // Keyboard shortcuts (A/B/C/D or 1/2/3/4, Left/Right arrows)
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

  const navigatorContent = (
    <div>
      <div style={{ marginBottom: 14 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 13,
            marginBottom: 6,
          }}
        >
          <Text strong style={{ color: "#102A43" }}>
            Tiến độ môn học
          </Text>
          <Text className="tabular-nums" style={{ color: "#486581", fontWeight: 600 }}>
            {subjectStats.learned}/{subjectStats.total} ({subjectStats.completion}%)
          </Text>
        </div>
        <Progress
          percent={subjectStats.completion}
          size="small"
          strokeColor={subject.accentColor}
          showInfo={false}
        />
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            marginTop: 8,
            fontSize: 12,
            color: "#486581",
          }}
        >
          <span>
            <span
              style={{
                display: "inline-block",
                width: 9,
                height: 9,
                borderRadius: 2,
                background: "#16A34A",
                marginRight: 4,
              }}
            />
            Đúng: <strong className="tabular-nums">{subjectStats.mastered}</strong>
          </span>
          <span>
            <span
              style={{
                display: "inline-block",
                width: 9,
                height: 9,
                borderRadius: 2,
                background: "#DC2626",
                marginRight: 4,
              }}
            />
            Sai: <strong className="tabular-nums">{subjectStats.wrong}</strong>
          </span>
          <span>
            <span
              style={{
                display: "inline-block",
                width: 9,
                height: 9,
                borderRadius: 99,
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
      {/* Subject Header Strip */}
      <div
        className="yn-card"
        style={{
          padding: "16px 20px",
          marginBottom: 16,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <Space size={8} style={{ marginBottom: 4 }}>
            <Tag
              style={{
                margin: 0,
                background: subject.badgeBg,
                color: subject.accentColor,
                border: "none",
                fontWeight: 700,
              }}
            >
              {subject.code}
            </Tag>
            <Text type="secondary" style={{ fontSize: 12.5 }}>
              {subject.sourceNote}
            </Text>
          </Space>
          <Title level={4} style={{ margin: 0, color: "#102A43" }}>
            {subject.name}
          </Title>
        </div>

        <Space wrap size={8}>
          <Button
            icon={<FileDoneOutlined />}
            type="primary"
            style={{ background: subject.accentColor, borderColor: subject.accentColor }}
            onClick={onSwitchToExam}
          >
            Thi thử môn này
          </Button>
          <Button
            icon={<SwapOutlined />}
            type={shuffledOrder ? "primary" : "default"}
            ghost={Boolean(shuffledOrder)}
            onClick={handleShuffle}
          >
            {shuffledOrder ? "Đang xáo trộn" : "Xáo trộn"}
          </Button>
          <Popconfirm
            title="Xóa toàn bộ tiến độ môn này?"
            description="Lịch sử làm đúng/sai và đánh dấu của môn này sẽ được đặt lại về ban đầu."
            okText="Xác nhận xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
            onConfirm={() => {
              onResetSubject(subjectId);
              setSessionSelected({});
              setCurrentIndex(0);
              message.success("Đã đặt lại tiến độ học môn " + subject.shortName);
            }}
          >
            <Button icon={<DeleteOutlined />} danger type="text">
              Đặt lại
            </Button>
          </Popconfirm>
        </Space>
      </div>

      {/* Filter Toolbar */}
      <div
        className="yn-card"
        style={{
          padding: "14px 16px",
          marginBottom: 18,
          display: "flex",
          flexDirection: "column",
          gap: 12,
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
          <div style={{ overflowX: "auto", maxWidth: "100%" }}>
            <Segmented
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val as FilterStatus);
                setCurrentIndex(0);
              }}
              options={[
                { label: `Tất cả (${subjectStats.total})`, value: "all" },
                { label: `Chưa học (${subjectStats.unlearned})`, value: "unlearned" },
                { label: `Đã học (${subjectStats.learned})`, value: "learned" },
                { label: `Câu sai (${subjectStats.wrong})`, value: "wrong" },
                { label: `Đánh dấu (${subjectStats.bookmarked})`, value: "bookmarked" },
              ]}
            />
          </div>

          <Space size={8} style={{ fontSize: 13, color: "#486581" }}>
            <span>Tự chuyển câu khi đúng</span>
            <Switch size="small" checked={autoNext} onChange={setAutoNext} />
          </Space>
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
              prefix={<SearchOutlined style={{ color: "#829AB1" }} />}
              placeholder="Tìm theo từ khóa hoặc số câu (vd: 45, xương bướm)..."
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setCurrentIndex(0);
              }}
            />
          </Col>
        </Row>
      </div>

      {/* Main Study Grid */}
      <Row gutter={[20, 20]}>
        <Col xs={24} lg={16}>
          {!currentQuestion ? (
            <Card className="yn-card" styles={{ body: { padding: "48px 24px" } }}>
              <Empty
                description={
                  <span style={{ color: "#486581" }}>
                    Không có câu hỏi nào phù hợp bộ lọc hiện tại.
                  </span>
                }
              >
                <Button
                  type="primary"
                  onClick={() => {
                    setStatusFilter("all");
                    setChapterFilter("ALL");
                    setSearchText("");
                  }}
                >
                  Xem tất cả câu hỏi
                </Button>
              </Empty>
            </Card>
          ) : (
            <Card className="yn-card" styles={{ body: { padding: "22px 24px" } }}>
              {/* Question Meta Top Bar */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  paddingBottom: 14,
                  marginBottom: 18,
                  borderBottom: "1px solid #EDF1F7",
                }}
              >
                <Space wrap size={8}>
                  <Tag
                    style={{
                      margin: 0,
                      background: "#0F3D5E",
                      color: "#FFFFFF",
                      border: "none",
                      fontWeight: 700,
                      fontSize: 13,
                      padding: "2px 10px",
                      borderRadius: 6,
                    }}
                    className="tabular-nums"
                  >
                    Câu {currentQuestion.number}
                  </Tag>
                  <Tag
                    style={{
                      margin: 0,
                      background: "#F1F5F9",
                      color: "#334E68",
                      border: "none",
                      fontWeight: 500,
                    }}
                  >
                    {currentQuestion.type === "true_false"
                      ? "Đúng / Sai"
                      : "Trắc nghiệm 4 đáp án"}
                  </Tag>
                  {currentProgress?.lastIsCorrect === true && (
                    <Tag color="success" style={{ margin: 0 }}>
                      Đã nắm vững
                    </Tag>
                  )}
                  {currentProgress?.lastIsCorrect === false && (
                    <Tag color="error" style={{ margin: 0 }}>
                      Cần ôn lại
                    </Tag>
                  )}
                </Space>

                <Space size={8}>
                  <Text type="secondary" className="tabular-nums" style={{ fontSize: 13 }}>
                    {safeIndex + 1} / {filteredQuestions.length}
                  </Text>
                  <Tooltip
                    title={
                      currentProgress?.bookmarked ? "Bỏ đánh dấu câu này" : "Đánh dấu để ôn lại"
                    }
                  >
                    <Button
                      size="small"
                      type={currentProgress?.bookmarked ? "primary" : "default"}
                      ghost={Boolean(currentProgress?.bookmarked)}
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
                      {currentProgress?.bookmarked ? "Đã lưu" : "Đánh dấu"}
                    </Button>
                  </Tooltip>
                </Space>
              </div>

              {/* Chapter subtitle */}
              <div style={{ fontSize: 12.5, color: "#627D98", fontWeight: 500, marginBottom: 8 }}>
                {currentQuestion.chapter}
              </div>

              {/* Question Stem */}
              <div
                style={{
                  fontSize: 17.5,
                  fontWeight: 600,
                  color: "#102A43",
                  lineHeight: 1.55,
                  marginBottom: 20,
                }}
              >
                {currentQuestion.question}
              </div>

              {/* Options */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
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
                      <span style={{ flex: 1, paddingTop: 2 }}>{text}</span>
                      {isAnswered && isCorrectOpt && (
                        <CheckCircleFilled
                          style={{ color: "#16A34A", fontSize: 19, marginTop: 4 }}
                        />
                      )}
                      {isAnswered && isUserPick && !isCorrectOpt && (
                        <CloseCircleFilled
                          style={{ color: "#DC2626", fontSize: 19, marginTop: 4 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Immediate Feedback & Explanation */}
              {activeSelected && (
                <div style={{ marginTop: 18 }}>
                  <Alert
                    type={activeSelected === currentQuestion.answer ? "success" : "error"}
                    showIcon
                    message={
                      <span style={{ fontWeight: 700 }}>
                        {activeSelected === currentQuestion.answer
                          ? "Chính xác! Bạn đã chọn đúng đáp án."
                          : `Chưa chính xác. Đáp án đúng là ${currentQuestion.answer}.`}
                      </span>
                    }
                    description={
                      <div style={{ marginTop: 4, color: "#243B53", lineHeight: 1.55 }}>
                        {currentQuestion.explanation}
                      </div>
                    }
                    style={{ borderRadius: 10 }}
                  />
                </div>
              )}

              {/* Bottom Navigation Footer */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  marginTop: 22,
                  paddingTop: 16,
                  borderTop: "1px solid #EDF1F7",
                }}
              >
                <Space>
                  <Button
                    icon={<LeftOutlined />}
                    disabled={safeIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  >
                    Câu trước
                  </Button>
                  {activeSelected && (
                    <Button icon={<RedoOutlined />} onClick={handleRetryCurrent}>
                      Làm lại câu này
                    </Button>
                  )}
                </Space>

                <Space>
                  <Button
                    className="yn-mobile-grid-btn"
                    icon={<AppstoreOutlined />}
                    onClick={() => setMobileGridOpen(true)}
                  >
                    Danh sách ({filteredQuestions.length})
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
                    Câu tiếp theo
                  </Button>
                </Space>
              </div>

              <div
                className="yn-kbd-hint"
                style={{
                  marginTop: 12,
                  fontSize: 12,
                  color: "#829AB1",
                  textAlign: "right",
                }}
              >
                Phím tắt: <strong>A / B / C / D</strong> (hoặc 1–4) để chọn đáp án •{" "}
                <strong>← / →</strong> chuyển câu
              </div>
            </Card>
          )}
        </Col>

        {/* Desktop Right Navigator */}
        <Col xs={0} lg={8}>
          <Card
            className="yn-card"
            title={
              <span style={{ fontWeight: 700, fontSize: 15, color: "#102A43" }}>
                Bảng câu hỏi ({filteredQuestions.length})
              </span>
            }
            styles={{ body: { padding: 16 } }}
            style={{ position: "sticky", top: 78 }}
          >
            {navigatorContent}
          </Card>
        </Col>
      </Row>

      {/* Mobile Question Grid Drawer */}
      <Drawer
        title={`Bảng câu hỏi (${filteredQuestions.length})`}
        placement="bottom"
        height="72vh"
        open={mobileGridOpen}
        onClose={() => setMobileGridOpen(false)}
      >
        {navigatorContent}
      </Drawer>

      <style jsx global>{`
        .yn-mobile-grid-btn {
          display: none !important;
        }
        @media (max-width: 991px) {
          .yn-mobile-grid-btn {
            display: inline-flex !important;
          }
          .yn-kbd-hint {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
