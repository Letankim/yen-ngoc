"use client";

import React, { useMemo, useState } from "react";
import {
  Button,
  Card,
  Col,
  Empty,
  Progress,
  Row,
  Segmented,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import {
  ArrowRightOutlined,
  BookOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  FileDoneOutlined,
  MedicineBoxOutlined,
  SafetyCertificateOutlined,
  StarOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import { ALL_QUESTIONS, ALL_QUESTIONS_BY_SUBJECT, SUBJECTS } from "@/data/subjects";
import { computeStats } from "@/lib/storage";
import type { ExamRecord, FilterStatus, ProgressStore, SubjectId } from "@/types/quiz";

const { Title, Text, Paragraph } = Typography;

interface DashboardViewProps {
  store: ProgressStore;
  onOpenStudy: (
    subjectId: SubjectId,
    options?: { status?: FilterStatus; chapter?: string }
  ) => void;
  onOpenExam: (subjectId: SubjectId) => void;
}

export default function DashboardView({
  store,
  onOpenStudy,
  onOpenExam,
}: DashboardViewProps) {
  const [chapterTab, setChapterTab] = useState<SubjectId>("gpsl");

  const overall = useMemo(
    () => computeStats(ALL_QUESTIONS, store.questions),
    [store.questions]
  );

  const subjectStats = useMemo(() => {
    return {
      gpsl: computeStats(ALL_QUESTIONS_BY_SUBJECT.gpsl, store.questions),
      gdqp: computeStats(ALL_QUESTIONS_BY_SUBJECT.gdqp, store.questions),
    };
  }, [store.questions]);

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
      {/* Top Executive Banner */}
      <div
        className="yn-card"
        style={{
          padding: "24px 28px",
          marginBottom: 20,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          borderLeft: "4px solid #0F3D5E",
        }}
      >
        <div>
          <Tag
            style={{
              background: "#EFF6FF",
              borderColor: "#BFDBFE",
              color: "#0F3D5E",
              fontWeight: 600,
              marginBottom: 8,
            }}
          >
            CỔNG ÔN THI TRẮC NGHIỆM CHÍNH QUY
          </Tag>
          <Title level={3} style={{ margin: "0 0 6px", color: "#102A43" }}>
            Chào mừng trở lại, Yến Ngọc
          </Title>
          <Text style={{ color: "#486581", fontSize: 14.5 }}>
            Hệ thống tự động lưu tiến độ học, thống kê câu làm sai và phân loại theo từng môn học & chương bài.
          </Text>
        </div>
        <Space wrap>
          <Button
            type="primary"
            size="large"
            icon={<BookOutlined />}
            onClick={() => onOpenStudy("gpsl", { status: "all" })}
          >
            Học Giải phẫu – Sinh lý
          </Button>
          <Button
            size="large"
            icon={<SafetyCertificateOutlined />}
            onClick={() => onOpenStudy("gdqp", { status: "all" })}
            style={{ borderColor: "#0F3D5E", color: "#0F3D5E" }}
          >
            Học GDQP – An ninh
          </Button>
        </Space>
      </div>

      {/* KPI Row */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={12} lg={6}>
          <Card size="small" className="yn-card" styles={{ body: { padding: 18 } }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                Tổng tiến độ ôn tập
              </Text>
              <BookOutlined style={{ color: "#0F3D5E", fontSize: 16 }} />
            </div>
            <div
              className="tabular-nums"
              style={{ fontSize: 26, fontWeight: 700, color: "#102A43", margin: "8px 0 4px" }}
            >
              {overall.learned}{" "}
              <span style={{ fontSize: 14, fontWeight: 500, color: "#627D98" }}>
                / {overall.total} câu
              </span>
            </div>
            <Progress
              percent={overall.completion}
              size="small"
              strokeColor="#0F3D5E"
              showInfo={false}
            />
          </Card>
        </Col>

        <Col xs={12} sm={12} lg={6}>
          <Card size="small" className="yn-card" styles={{ body: { padding: 18 } }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                Tỷ lệ trả lời đúng
              </Text>
              <CheckCircleOutlined style={{ color: "#15803D", fontSize: 16 }} />
            </div>
            <div
              className="tabular-nums"
              style={{ fontSize: 26, fontWeight: 700, color: "#15803D", margin: "8px 0 4px" }}
            >
              {overall.accuracy}%
            </div>
            <Text style={{ fontSize: 12.5, color: "#627D98" }}>
              Đã nắm vững {overall.mastered} câu hỏi
            </Text>
          </Card>
        </Col>

        <Col xs={12} sm={12} lg={6}>
          <Card size="small" className="yn-card" styles={{ body: { padding: 18 } }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                Câu làm sai cần ôn
              </Text>
              <ExclamationCircleOutlined style={{ color: "#DC2626", fontSize: 16 }} />
            </div>
            <div
              className="tabular-nums"
              style={{ fontSize: 26, fontWeight: 700, color: "#B91C1C", margin: "8px 0 4px" }}
            >
              {overall.wrong}
            </div>
            <Text style={{ fontSize: 12.5, color: "#627D98" }}>
              Tự động gom vào danh sách ôn lại
            </Text>
          </Card>
        </Col>

        <Col xs={12} sm={12} lg={6}>
          <Card size="small" className="yn-card" styles={{ body: { padding: 18 } }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                Câu đã đánh dấu
              </Text>
              <StarOutlined style={{ color: "#D97706", fontSize: 16 }} />
            </div>
            <div
              className="tabular-nums"
              style={{ fontSize: 26, fontWeight: 700, color: "#B45309", margin: "8px 0 4px" }}
            >
              {overall.bookmarked}
            </div>
            <Text style={{ fontSize: 12.5, color: "#627D98" }}>
              Lưu các câu trọng tâm khó nhớ
            </Text>
          </Card>
        </Col>
      </Row>

      {/* Subject Cards */}
      <Title level={4} style={{ margin: "0 0 14px", color: "#102A43" }}>
        Danh sách môn học
      </Title>
      <Row gutter={[20, 20]} style={{ marginBottom: 28 }}>
        {SUBJECTS.map((subj) => {
          const st = subjectStats[subj.id];
          const Icon =
            subj.id === "gpsl" ? MedicineBoxOutlined : SafetyCertificateOutlined;
          return (
            <Col xs={24} lg={12} key={subj.id}>
              <Card
                className="yn-card"
                styles={{ body: { padding: 24 } }}
                style={{ height: "100%" }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 12,
                    marginBottom: 14,
                  }}
                >
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 10,
                        background: subj.badgeBg,
                        color: subj.accentColor,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 20,
                        flexShrink: 0,
                      }}
                    >
                      <Icon />
                    </div>
                    <div>
                      <Space size={8} style={{ marginBottom: 2 }}>
                        <Tag
                          style={{
                            margin: 0,
                            background: subj.badgeBg,
                            color: subj.accentColor,
                            border: "none",
                            fontWeight: 600,
                          }}
                        >
                          {subj.code}
                        </Tag>
                        <Text type="secondary" style={{ fontSize: 12.5 }}>
                          {subj.chapters.length} chuyên đề • {subj.totalQuestions} câu
                        </Text>
                      </Space>
                      <Title level={4} style={{ margin: 0, color: "#102A43" }}>
                        {subj.name}
                      </Title>
                    </div>
                  </div>
                </div>

                <Paragraph
                  style={{ color: "#486581", fontSize: 14, marginBottom: 16, minHeight: 42 }}
                >
                  {subj.description}
                </Paragraph>

                {/* Progress Bar */}
                <div
                  style={{
                    background: "#F8FAFC",
                    border: "1px solid #EDF1F7",
                    borderRadius: 10,
                    padding: "12px 14px",
                    marginBottom: 18,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 6,
                      fontSize: 13,
                    }}
                  >
                    <span style={{ color: "#334E68", fontWeight: 500 }}>
                      Đã học:{" "}
                      <strong className="tabular-nums">
                        {st.learned}/{st.total}
                      </strong>{" "}
                      ({st.completion}%)
                    </span>
                    <span style={{ color: "#15803D", fontWeight: 600 }} className="tabular-nums">
                      Đúng {st.mastered} • Sai {st.wrong}
                    </span>
                  </div>
                  <Progress
                    percent={st.completion}
                    strokeColor={subj.accentColor}
                    trailColor="#E2E8F0"
                    showInfo={false}
                    size="small"
                  />
                </div>

                <Space wrap size={10}>
                  <Button
                    type="primary"
                    icon={<ArrowRightOutlined />}
                    onClick={() => onOpenStudy(subj.id, { status: "all" })}
                    style={{ background: subj.accentColor, borderColor: subj.accentColor }}
                  >
                    {st.learned > 0 ? "Tiếp tục luyện tập" : "Bắt đầu học"}
                  </Button>
                  <Button
                    danger={st.wrong > 0}
                    disabled={st.wrong === 0}
                    icon={<ExclamationCircleOutlined />}
                    onClick={() => onOpenStudy(subj.id, { status: "wrong" })}
                  >
                    Ôn câu sai ({st.wrong})
                  </Button>
                  <Button
                    icon={<FileDoneOutlined />}
                    onClick={() => onOpenExam(subj.id)}
                  >
                    Thi thử
                  </Button>
                </Space>
              </Card>
            </Col>
          );
        })}
      </Row>

      {/* Chapter Progress Breakdown & Recent Exams */}
      <Row gutter={[20, 20]}>
        <Col xs={24} xl={15}>
          <Card
            className="yn-card"
            title={
              <span style={{ fontWeight: 700, color: "#102A43" }}>
                Chi tiết tiến độ theo chuyên đề
              </span>
            }
            extra={
              <Segmented
                value={chapterTab}
                onChange={(val) => setChapterTab(val as SubjectId)}
                options={[
                  { label: "Giải phẫu – Sinh lý", value: "gpsl" },
                  { label: "GDQP – An ninh", value: "gdqp" },
                ]}
              />
            }
            styles={{ body: { padding: "0 0 8px" } }}
          >
            <Table
              dataSource={chapterRows}
              pagination={false}
              size="middle"
              scroll={{ x: 560 }}
              columns={[
                {
                  title: "Chương / Bài học",
                  dataIndex: "chapter",
                  key: "chapter",
                  render: (text: string) => (
                    <Text strong style={{ color: "#102A43", fontSize: 13.5 }}>
                      {text}
                    </Text>
                  ),
                },
                {
                  title: "Tiến độ",
                  key: "progress",
                  width: 150,
                  render: (_, r) => (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Progress
                        percent={r.completion}
                        size="small"
                        showInfo={false}
                        strokeColor={chapterTab === "gpsl" ? "#0E7C66" : "#0F3D5E"}
                        style={{ margin: 0, width: 70 }}
                      />
                      <Text className="tabular-nums" style={{ fontSize: 12.5, color: "#486581" }}>
                        {r.learned}/{r.total}
                      </Text>
                    </div>
                  ),
                },
                {
                  title: "Sai",
                  dataIndex: "wrong",
                  key: "wrong",
                  width: 68,
                  align: "center",
                  render: (w: number) =>
                    w > 0 ? (
                      <Tag color="error" style={{ margin: 0 }} className="tabular-nums">
                        {w}
                      </Tag>
                    ) : (
                      <Text type="secondary">0</Text>
                    ),
                },
                {
                  title: "",
                  key: "action",
                  width: 96,
                  align: "right",
                  render: (_, r) => (
                    <Button
                      type="link"
                      size="small"
                      onClick={() =>
                        onOpenStudy(chapterTab, { chapter: r.chapter, status: "all" })
                      }
                    >
                      Ôn bài
                    </Button>
                  ),
                },
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} xl={9}>
          <Card
            className="yn-card"
            title={
              <Space>
                <TrophyOutlined style={{ color: "#0F3D5E" }} />
                <span style={{ fontWeight: 700, color: "#102A43" }}>Lịch sử thi thử</span>
              </Space>
            }
            styles={{ body: { padding: store.examHistory.length ? "12px 16px" : "28px 16px" } }}
          >
            {store.examHistory.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <span style={{ color: "#627D98" }}>
                    Chưa có bài thi thử nào. Thử sức ngay để kiểm tra kiến thức!
                  </span>
                }
              >
                <Button type="primary" onClick={() => onOpenExam("gpsl")}>
                  Làm đề thi thử đầu tiên
                </Button>
              </Empty>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {store.examHistory.slice(0, 6).map((rec: ExamRecord) => {
                  const passed = rec.score10 >= 5;
                  return (
                    <div
                      key={rec.id}
                      style={{
                        padding: "12px 14px",
                        borderRadius: 10,
                        border: "1px solid #EDF1F7",
                        background: "#F8FAFC",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <div>
                        <Text strong style={{ color: "#102A43", display: "block", fontSize: 13.5 }}>
                          {rec.subjectName}
                        </Text>
                        <Space size={10} style={{ fontSize: 12, color: "#627D98", marginTop: 2 }}>
                          <span className="tabular-nums">
                            Đúng {rec.correctCount}/{rec.totalQuestions}
                          </span>
                          <span>
                            <ClockCircleOutlined /> {formatDuration(rec.durationSeconds)}
                          </span>
                        </Space>
                      </div>
                      <Tag
                        color={passed ? "success" : "error"}
                        style={{
                          margin: 0,
                          fontSize: 14,
                          fontWeight: 700,
                          padding: "3px 10px",
                          borderRadius: 8,
                        }}
                        className="tabular-nums"
                      >
                        {rec.score10.toFixed(1)} đ
                      </Tag>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
