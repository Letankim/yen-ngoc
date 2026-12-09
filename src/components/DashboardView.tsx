"use client";

import React, { useMemo, useState } from "react";
import { Button, Col, Empty, Progress, Row, Table, Tag, Typography } from "antd";
import {
  ArrowRightOutlined,
  BookOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloudOutlined,
  ExclamationCircleOutlined,
  ExperimentOutlined,
  EyeOutlined,
  FileDoneOutlined,
  LaptopOutlined,
  MedicineBoxOutlined,
  ReadOutlined,
  SafetyCertificateOutlined,
  StarOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import {
  ALL_QUESTIONS,
  ALL_QUESTIONS_BY_SUBJECT,
  SUBJECTS,
  SUBJECT_MAP,
} from "@/data/subjects";
import { computeStats } from "@/lib/storage";
import type { AuthUser, ExamRecord, FilterStatus, ProgressStore, SubjectId } from "@/types/quiz";

const { Text } = Typography;

interface DashboardViewProps {
  user: AuthUser;
  store: ProgressStore;
  onOpenStudy: (
    subjectId: SubjectId,
    options?: { status?: FilterStatus; chapter?: string }
  ) => void;
  onOpenExam: (subjectId: SubjectId) => void;
  onOpenExamReview: (record: ExamRecord) => void;
}

export default function DashboardView({
  user,
  store,
  onOpenStudy,
  onOpenExam,
  onOpenExamReview,
}: DashboardViewProps) {
  const [chapterTab, setChapterTab] = useState<SubjectId>("gpsl");

  const overall = useMemo(
    () => computeStats(ALL_QUESTIONS, store.questions),
    [store.questions]
  );

  const subjectStats = useMemo(
    () => ({
      gpsl: computeStats(ALL_QUESTIONS_BY_SUBJECT.gpsl, store.questions),
      gdqp: computeStats(ALL_QUESTIONS_BY_SUBJECT.gdqp, store.questions),
      vskst: computeStats(ALL_QUESTIONS_BY_SUBJECT.vskst, store.questions),
      tinhoc: computeStats(ALL_QUESTIONS_BY_SUBJECT.tinhoc, store.questions),
    }),
    [store.questions]
  );

  const chapterRows = useMemo(() => {
    const qs = ALL_QUESTIONS_BY_SUBJECT[chapterTab];
    const groups = new Map<string, typeof qs>();
    for (const q of qs) {
      const arr = groups.get(q.chapter) ?? [];
      arr.push(q);
      groups.set(q.chapter, arr);
    }
    return Array.from(groups.entries()).map(([chapter, list], idx) => {
      const s = computeStats(list, store.questions);
      return {
        key: `${chapterTab}-${idx}`,
        chapter,
        ...s,
      };
    });
  }, [chapterTab, store.questions]);

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}p ${s.toString().padStart(2, "0")}s`;
  };

  return (
    <div className="yn-container">
      {/* Top Compact Header */}
      <div className="yn-panel yn-page-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <h1 className="yn-page-title">Chào {user.displayName} 🐝</h1>
            <Tag
              icon={<CloudOutlined />}
              style={{
                margin: 0,
                background: "#F0FDF4",
                borderColor: "#BBF7D0",
                color: "#166534",
                fontSize: 11.5,
                fontWeight: 600,
              }}
            >
              Đã lưu tự động
            </Tag>
          </div>
          <p className="yn-page-subtitle">
            Tiến độ học và lịch sử thi thử được lưu tự động theo tài khoản của bạn.
          </p>
        </div>
        <div
          className="yn-page-header-actions"
          style={{ display: "flex", gap: 8, flexWrap: "wrap", flexShrink: 0 }}
        >
          <Button
            type="primary"
            icon={<MedicineBoxOutlined />}
            onClick={() => onOpenStudy("gpsl", { status: "all" })}
            style={{ background: "#0E745E", borderColor: "#0E745E" }}
          >
            Giải phẫu – SL
          </Button>
          <Button
            type="primary"
            icon={<SafetyCertificateOutlined />}
            onClick={() => onOpenStudy("gdqp", { status: "all" })}
          >
            GDQP – An ninh
          </Button>
          <Button
            type="primary"
            icon={<ExperimentOutlined />}
            onClick={() => onOpenStudy("vskst", { status: "all" })}
            style={{ background: "#4338CA", borderColor: "#4338CA" }}
          >
            Vi sinh – KST
          </Button>
          <Button
            type="primary"
            icon={<LaptopOutlined />}
            onClick={() => onOpenStudy("tinhoc", { status: "all" })}
            style={{ background: "#0369A1", borderColor: "#0369A1" }}
          >
            Tin học
          </Button>
        </div>
      </div>

      {/* KPI Summary Row */}
      <Row gutter={[12, 12]} style={{ marginBottom: 22 }}>
        <Col xs={12} lg={6}>
          <div className="yn-panel" style={{ padding: "14px 16px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span
                style={{
                  fontSize: 12.5,
                  color: "#475569",
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                }}
              >
                Đã học
              </span>
              <BookOutlined style={{ color: "#143D60", fontSize: 14 }} />
            </div>
            <div
              className="tabular-nums"
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "#0F172A",
                margin: "6px 0 6px",
                whiteSpace: "nowrap",
              }}
            >
              {overall.learned}
              <span style={{ fontSize: 13, fontWeight: 500, color: "#64748B" }}>
                {" "}
                / {overall.total}
              </span>
            </div>
            <Progress
              percent={overall.completion}
              size="small"
              strokeColor="#143D60"
              trailColor="#E2E8F0"
              showInfo={false}
              style={{ margin: 0 }}
            />
          </div>
        </Col>

        <Col xs={12} lg={6}>
          <div className="yn-panel" style={{ padding: "14px 16px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span
                style={{
                  fontSize: 12.5,
                  color: "#475569",
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                }}
              >
                Tỷ lệ đúng
              </span>
              <CheckCircleOutlined style={{ color: "#15803D", fontSize: 14 }} />
            </div>
            <div
              className="tabular-nums"
              style={{ fontSize: 22, fontWeight: 700, color: "#15803D", margin: "6px 0 4px" }}
            >
              {overall.accuracy}%
            </div>
            <div style={{ fontSize: 12, color: "#64748B", whiteSpace: "nowrap" }}>
              Đúng {overall.mastered} câu
            </div>
          </div>
        </Col>

        <Col xs={12} lg={6}>
          <div className="yn-panel" style={{ padding: "14px 16px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span
                style={{
                  fontSize: 12.5,
                  color: "#475569",
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                }}
              >
                Câu làm sai
              </span>
              <ExclamationCircleOutlined style={{ color: "#B91C1C", fontSize: 14 }} />
            </div>
            <div
              className="tabular-nums"
              style={{ fontSize: 22, fontWeight: 700, color: "#B91C1C", margin: "6px 0 4px" }}
            >
              {overall.wrong}
            </div>
            <div style={{ fontSize: 12, color: "#64748B", whiteSpace: "nowrap" }}>
              Cần ôn luyện lại
            </div>
          </div>
        </Col>

        <Col xs={12} lg={6}>
          <div className="yn-panel" style={{ padding: "14px 16px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span
                style={{
                  fontSize: 12.5,
                  color: "#475569",
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                }}
              >
                Đã đánh dấu
              </span>
              <StarOutlined style={{ color: "#B45309", fontSize: 14 }} />
            </div>
            <div
              className="tabular-nums"
              style={{ fontSize: 22, fontWeight: 700, color: "#B45309", margin: "6px 0 4px" }}
            >
              {overall.bookmarked}
            </div>
            <div style={{ fontSize: 12, color: "#64748B", whiteSpace: "nowrap" }}>
              Câu trọng tâm
            </div>
          </div>
        </Col>
      </Row>

      {/* Subjects */}
      <h2 className="yn-section-heading">Môn học</h2>
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {SUBJECTS.map((subj) => {
          const st = subjectStats[subj.id];
          const Icon =
            subj.id === "gpsl"
              ? MedicineBoxOutlined
              : subj.id === "gdqp"
              ? SafetyCertificateOutlined
              : subj.id === "vskst"
              ? ExperimentOutlined
              : LaptopOutlined;
          return (
            <Col xs={24} md={12} key={subj.id}>
              <div
                className="yn-panel"
                style={{
                  padding: "18px 20px",
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      marginBottom: 10,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 3,
                          background: subj.badgeBg,
                          color: subj.accentColor,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 17,
                          flexShrink: 0,
                        }}
                      >
                        <Icon />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: 16,
                            color: "#0F172A",
                            lineHeight: 1.3,
                          }}
                        >
                          {subj.name}
                        </div>
                        <div style={{ fontSize: 12.5, color: "#64748B", marginTop: 2 }}>
                          {subj.chapters.length} chuyên đề • {subj.totalQuestions} câu hỏi
                        </div>
                      </div>
                    </div>
                  </div>

                  <p
                    style={{
                      margin: "0 0 14px",
                      fontSize: 13.5,
                      color: "#475569",
                      lineHeight: 1.5,
                    }}
                  >
                    {subj.description}
                  </p>

                  {/* Progress Box */}
                  <div
                    style={{
                      background: "#F8FAFC",
                      border: "1px solid #E7ECF2",
                      borderRadius: 3,
                      padding: "10px 12px",
                      marginBottom: 16,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 6,
                        fontSize: 12.5,
                        gap: 8,
                      }}
                    >
                      <span style={{ color: "#334155", whiteSpace: "nowrap" }}>
                        Tiến độ:{" "}
                        <strong className="tabular-nums">
                          {st.learned}/{st.total}
                        </strong>{" "}
                        ({st.completion}%)
                      </span>
                      <span
                        className="tabular-nums"
                        style={{ color: "#475569", whiteSpace: "nowrap" }}
                      >
                        <span style={{ color: "#15803D", fontWeight: 600 }}>Đúng {st.mastered}</span>
                        {" · "}
                        <span style={{ color: "#B91C1C", fontWeight: 600 }}>Sai {st.wrong}</span>
                      </span>
                    </div>
                    <Progress
                      percent={st.completion}
                      strokeColor={subj.accentColor}
                      trailColor="#E2E8F0"
                      showInfo={false}
                      size="small"
                      style={{ margin: 0 }}
                    />
                  </div>
                </div>

                <div className="yn-subject-actions">
                  <Button
                    type="primary"
                    icon={<ArrowRightOutlined />}
                    onClick={() => onOpenStudy(subj.id, { status: "all" })}
                    style={{ background: subj.accentColor, borderColor: subj.accentColor }}
                  >
                    {st.learned > 0 ? "Học tiếp" : "Bắt đầu học"}
                  </Button>
                  <Button
                    danger={st.wrong > 0}
                    disabled={st.wrong === 0}
                    icon={<ExclamationCircleOutlined />}
                    onClick={() => onOpenStudy(subj.id, { status: "wrong" })}
                  >
                    Câu sai ({st.wrong})
                  </Button>
                  <Button icon={<FileDoneOutlined />} onClick={() => onOpenExam(subj.id)}>
                    Thi thử
                  </Button>
                </div>
              </div>
            </Col>
          );
        })}
      </Row>

      {/* Chapter Progress & Exam History */}
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={15}>
          <div className="yn-panel" style={{ overflow: "hidden" }}>
            <div
              style={{
                padding: "14px 16px",
                borderBottom: "1px solid #E7ECF2",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <span style={{ fontWeight: 700, fontSize: 14.5, color: "#0F172A" }}>
                Tiến độ theo chuyên đề
              </span>
              <div className="yn-filter-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={chapterTab === "gpsl"}
                  className={`yn-filter-tab ${chapterTab === "gpsl" ? "is-active" : ""}`}
                  onClick={() => setChapterTab("gpsl")}
                >
                  <MedicineBoxOutlined />
                  <span>Giải phẫu – SL</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chapterTab === "gdqp"}
                  className={`yn-filter-tab ${chapterTab === "gdqp" ? "is-active" : ""}`}
                  onClick={() => setChapterTab("gdqp")}
                >
                  <SafetyCertificateOutlined />
                  <span>GDQP – An ninh</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chapterTab === "vskst"}
                  className={`yn-filter-tab ${chapterTab === "vskst" ? "is-active" : ""}`}
                  onClick={() => setChapterTab("vskst")}
                >
                  <ExperimentOutlined />
                  <span>Vi sinh – KST</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chapterTab === "tinhoc"}
                  className={`yn-filter-tab ${chapterTab === "tinhoc" ? "is-active" : ""}`}
                  onClick={() => setChapterTab("tinhoc")}
                >
                  <LaptopOutlined />
                  <span>Tin học</span>
                </button>
              </div>
            </div>

            <Table
              dataSource={chapterRows}
              pagination={false}
              size="small"
              scroll={{ x: 520 }}
              columns={[
                {
                  title: "Chương / Bài học",
                  dataIndex: "chapter",
                  key: "chapter",
                  render: (text: string) => (
                    <Text style={{ color: "#0F172A", fontWeight: 500, fontSize: 13 }}>
                      {text}
                    </Text>
                  ),
                },
                {
                  title: "Tiến độ",
                  key: "progress",
                  width: 130,
                  render: (_, r) => (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Progress
                        percent={r.completion}
                        size="small"
                        showInfo={false}
                        strokeColor={SUBJECT_MAP[chapterTab].accentColor}
                        style={{ margin: 0, width: 58 }}
                      />
                      <span
                        className="tabular-nums"
                        style={{ fontSize: 12, color: "#475569", whiteSpace: "nowrap" }}
                      >
                        {r.learned}/{r.total}
                      </span>
                    </div>
                  ),
                },
                {
                  title: "Sai",
                  dataIndex: "wrong",
                  key: "wrong",
                  width: 56,
                  align: "center",
                  render: (w: number) =>
                    w > 0 ? (
                      <Tag color="error" style={{ margin: 0 }} className="tabular-nums">
                        {w}
                      </Tag>
                    ) : (
                      <span style={{ color: "#94A3B8", fontSize: 12 }}>0</span>
                    ),
                },
                {
                  title: "",
                  key: "action",
                  width: 106,
                  align: "right",
                  render: (_, r) => (
                    <Button
                      size="small"
                      type="default"
                      icon={<ReadOutlined />}
                      onClick={() =>
                        onOpenStudy(chapterTab, { chapter: r.chapter, status: "all" })
                      }
                      style={{
                        fontSize: 12.5,
                        height: 28,
                        borderColor: SUBJECT_MAP[chapterTab].accentColor,
                        color: SUBJECT_MAP[chapterTab].accentColor,
                      }}
                    >
                      Ôn bài
                    </Button>
                  ),
                },
              ]}
            />
          </div>
        </Col>

        <Col xs={24} xl={9}>
          <div className="yn-panel" style={{ height: "100%" }}>
            <div
              style={{
                padding: "14px 16px",
                borderBottom: "1px solid #E7ECF2",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <TrophyOutlined style={{ color: "#143D60" }} />
                <span style={{ fontWeight: 700, fontSize: 14.5, color: "#0F172A" }}>
                  Lịch sử thi thử
                </span>
              </div>
              {store.examHistory.length > 0 && (
                <span style={{ fontSize: 12, color: "#64748B" }}>Bấm để xem lại</span>
              )}
            </div>

            <div style={{ padding: store.examHistory.length ? 14 : "28px 16px" }}>
              {store.examHistory.length === 0 ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    <span style={{ color: "#64748B", fontSize: 13 }}>
                      Chưa có bài thi thử nào.
                    </span>
                  }
                >
                  <Button
                    type="primary"
                    size="small"
                    icon={<FileDoneOutlined />}
                    onClick={() => onOpenExam("gpsl")}
                  >
                    Làm đề thi thử
                  </Button>
                </Empty>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {store.examHistory.slice(0, 8).map((rec: ExamRecord) => {
                    const passed = rec.score10 >= 5;
                    return (
                      <div
                        key={rec.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onOpenExamReview(rec)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onOpenExamReview(rec);
                          }
                        }}
                        className="yn-history-item"
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontWeight: 600,
                              color: "#0F172A",
                              fontSize: 13.5,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {rec.subjectName}
                          </div>
                          <div
                            className="tabular-nums"
                            style={{
                              fontSize: 12,
                              color: "#64748B",
                              marginTop: 2,
                              display: "flex",
                              gap: 10,
                            }}
                          >
                            <span>
                              Đúng {rec.correctCount}/{rec.totalQuestions}
                            </span>
                            <span>
                              <ClockCircleOutlined /> {formatDuration(rec.durationSeconds)}
                            </span>
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                          <Tag
                            color={passed ? "success" : "error"}
                            style={{
                              margin: 0,
                              fontSize: 12.5,
                              fontWeight: 700,
                              padding: "1px 7px",
                            }}
                            className="tabular-nums"
                          >
                            {rec.score10.toFixed(1)} đ
                          </Tag>
                          <Button
                            size="small"
                            icon={<EyeOutlined />}
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenExamReview(rec);
                            }}
                            style={{ height: 26, fontSize: 12 }}
                          >
                            Xem lại
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
}
