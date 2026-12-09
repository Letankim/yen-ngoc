"use client";

import React, { useState } from "react";
import { Button, Drawer, Dropdown, type MenuProps } from "antd";
import {
  BookOutlined,
  CheckOutlined,
  CloseOutlined,
  DashboardOutlined,
  DownOutlined,
  ExclamationCircleOutlined,
  ExperimentOutlined,
  FileDoneOutlined,
  LaptopOutlined,
  LogoutOutlined,
  MenuOutlined,
  MedicineBoxOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { SUBJECTS, SUBJECT_MAP } from "@/data/subjects";
import type { AppView, AuthUser, SubjectId } from "@/types/quiz";

function getSubjectIcon(subjectId: SubjectId) {
  switch (subjectId) {
    case "gpsl":
      return <MedicineBoxOutlined />;
    case "gdqp":
      return <SafetyCertificateOutlined />;
    case "vskst":
      return <ExperimentOutlined />;
    case "tinhoc":
      return <LaptopOutlined />;
    default:
      return <BookOutlined />;
  }
}

interface AppHeaderProps {
  user: AuthUser;
  activeView: AppView;
  activeSubject: SubjectId;
  totalWrong: number;
  onNavigateDashboard: () => void;
  onSelectSubject: (subjectId: SubjectId, mode?: "study" | "exam") => void;
  onReviewAllWrong: () => void;
  onLogout: () => void;
}

export default function AppHeader({
  user,
  activeView,
  activeSubject,
  totalWrong,
  onNavigateDashboard,
  onSelectSubject,
  onReviewAllWrong,
  onLogout,
}: AppHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [subjectsOpen, setSubjectsOpen] = useState(false);

  const isDashboardActive = activeView === "dashboard";
  const isStudyActive = activeView === "study";
  const isExamActive = activeView === "exam";
  const activeSubjectInfo = SUBJECT_MAP[activeSubject];

  const subjectMenuItems: MenuProps["items"] = [
    {
      type: "group",
      label: `Chọn môn ôn tập (${SUBJECTS.length})`,
      children: SUBJECTS.map((subj) => {
        const isCurrent = isStudyActive && activeSubject === subj.id;
        return {
          key: `study-${subj.id}`,
          label: (
            <div className={`yn-dropdown-subject-row ${isCurrent ? "is-current" : ""}`}>
              <span
                className="yn-dropdown-subject-icon"
                style={{
                  background: subj.badgeBg,
                  color: subj.accentColor,
                  borderColor: `${subj.accentColor}26`,
                }}
              >
                {getSubjectIcon(subj.id)}
              </span>
              <div className="yn-dropdown-subject-meta">
                <div className="yn-dropdown-subject-name">{subj.name}</div>
                <div className="yn-dropdown-subject-sub">
                  {subj.totalQuestions} câu · {subj.chapters.length} chuyên đề
                </div>
              </div>
              {isCurrent && (
                <CheckOutlined
                  style={{ color: "#143D60", fontSize: 12.5, flexShrink: 0 }}
                />
              )}
            </div>
          ),
          onClick: () => {
            onSelectSubject(subj.id, "study");
            setSubjectsOpen(false);
          },
        };
      }),
    },
  ];

  return (
    <header className="yn-header">
      <div className="yn-header-inner">
        <button type="button" className="yn-brand" onClick={onNavigateDashboard}>
          <div className="yn-brand-mark" aria-hidden="true">
            🐝
          </div>
          <div>
            <div className="yn-brand-title">Ong dò dẽ</div>
            <div className="yn-brand-sub">Ôn thi Trắc nghiệm</div>
          </div>
        </button>

        <nav className="yn-desktop-nav" aria-label="Điều hướng chính">
          <button
            type="button"
            className={`yn-nav-btn ${isDashboardActive ? "is-active" : ""}`}
            onClick={onNavigateDashboard}
          >
            <DashboardOutlined />
            <span>Tổng quan</span>
          </button>

          <Dropdown
            trigger={["click"]}
            placement="bottomLeft"
            open={subjectsOpen}
            onOpenChange={setSubjectsOpen}
            menu={{
              items: subjectMenuItems,
              className: "yn-subject-dropdown-menu",
            }}
          >
            <button
              type="button"
              className={`yn-nav-btn ${isStudyActive ? "is-active" : ""} ${
                subjectsOpen ? "is-open" : ""
              }`}
              aria-expanded={subjectsOpen}
              aria-haspopup="menu"
            >
              <BookOutlined />
              <span>Môn học</span>
              {isStudyActive && activeSubjectInfo && (
                <span
                  className="yn-nav-subject-badge"
                  style={{
                    background: activeSubjectInfo.badgeBg,
                    color: activeSubjectInfo.accentColor,
                    border: `1px solid ${activeSubjectInfo.accentColor}33`,
                  }}
                >
                  {activeSubjectInfo.code}
                </span>
              )}
              <DownOutlined
                style={{
                  fontSize: 10.5,
                  transition: "transform 0.16s ease",
                  transform: subjectsOpen ? "rotate(180deg)" : "rotate(0deg)",
                }}
              />
            </button>
          </Dropdown>

          <button
            type="button"
            className={`yn-nav-btn ${isExamActive ? "is-active" : ""}`}
            onClick={() => onSelectSubject(activeSubject, "exam")}
          >
            <FileDoneOutlined />
            <span>Thi thử</span>
          </button>
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          {totalWrong > 0 && (
            <button
              type="button"
              onClick={onReviewAllWrong}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                height: 32,
                padding: "0 10px",
                borderRadius: 3,
                border: "1px solid #FECACA",
                background: "#FEF2F2",
                color: "#991B1B",
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
                whiteSpace: "nowrap",
                fontFamily: "inherit",
              }}
            >
              <ExclamationCircleOutlined />
              <span>Sai ({totalWrong})</span>
            </button>
          )}

          <span
            className="yn-hide-sm"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              height: 32,
              padding: "0 10px",
              borderRadius: 3,
              border: "1px solid #E2E8F0",
              background: "#F8FAFC",
              color: "#334155",
              fontSize: 12.5,
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
            title={`Tài khoản: ${user.username}`}
          >
            <UserOutlined style={{ color: "#143D60" }} />
            <span>{user.username}</span>
          </span>

          <Button
            className="yn-hide-sm"
            size="small"
            icon={<LogoutOutlined />}
            onClick={onLogout}
            style={{ height: 32, fontSize: 12.5 }}
          >
            Đăng xuất
          </Button>

          <Button
            type="text"
            icon={<MenuOutlined style={{ fontSize: 17, color: "#0F172A" }} />}
            onClick={() => setDrawerOpen(true)}
            className="yn-mobile-menu-btn"
            aria-label="Mở menu"
            style={{ width: 34, height: 34, padding: 0 }}
          />
        </div>
      </div>

      <Drawer
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="yn-brand-mark" style={{ fontSize: 20 }} aria-hidden="true">
              🐝
            </span>
            <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>Ong dò dẽ</span>
          </div>
        }
        closeIcon={<CloseOutlined style={{ color: "#334155", fontSize: 15 }} />}
        placement="right"
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        width={270}
        styles={{
          header: {
            background: "#FFFFFF",
            borderBottom: "1px solid #E7ECF2",
            padding: "14px 16px",
          },
          body: {
            background: "#FFFFFF",
            padding: "12px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          },
        }}
      >
        <div>
          {/* Account Info Strip */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 12px",
              marginBottom: 12,
              background: "#F8FAFC",
              border: "1px solid #E7ECF2",
              borderRadius: 4,
            }}
          >
            <UserOutlined style={{ fontSize: 16, color: "#143D60" }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "#0F172A" }}>
                {user.displayName}
              </div>
              <div style={{ fontSize: 12, color: "#64748B" }}>@{user.username}</div>
            </div>
          </div>

          <div className="yn-drawer-nav">
            <button
              type="button"
              className={`yn-drawer-nav-item ${isDashboardActive ? "is-active" : ""}`}
              onClick={() => {
                onNavigateDashboard();
                setDrawerOpen(false);
              }}
            >
              <span className="yn-drawer-nav-icon">
                <DashboardOutlined />
              </span>
              <span>Tổng quan</span>
            </button>

            <div className="yn-drawer-section-label">Môn học</div>

            {SUBJECTS.map((subj) => {
              const isCurrent = isStudyActive && activeSubject === subj.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  className={`yn-drawer-nav-item ${isCurrent ? "is-active" : ""}`}
                  onClick={() => {
                    onSelectSubject(subj.id, "study");
                    setDrawerOpen(false);
                  }}
                >
                  <span
                    className="yn-drawer-nav-icon"
                    style={{ color: isCurrent ? "#143D60" : subj.accentColor }}
                  >
                    {getSubjectIcon(subj.id)}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>{subj.shortName}</span>
                  <span className="yn-drawer-subject-count tabular-nums">
                    {subj.totalQuestions} câu
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              className={`yn-drawer-nav-item ${isExamActive ? "is-active" : ""}`}
              style={{ marginTop: 4 }}
              onClick={() => {
                onSelectSubject(activeSubject, "exam");
                setDrawerOpen(false);
              }}
            >
              <span className="yn-drawer-nav-icon">
                <FileDoneOutlined />
              </span>
              <span>Thi thử</span>
            </button>
          </div>

          {totalWrong > 0 && (
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid #E7ECF2" }}>
              <button
                type="button"
                onClick={() => {
                  onReviewAllWrong();
                  setDrawerOpen(false);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  height: 38,
                  borderRadius: 4,
                  border: "1px solid #FECACA",
                  background: "#FEF2F2",
                  color: "#991B1B",
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                <ExclamationCircleOutlined />
                <span>Ôn ngay câu sai ({totalWrong})</span>
              </button>
            </div>
          )}
        </div>

        <div style={{ marginTop: 20, paddingTop: 12, borderTop: "1px solid #E7ECF2" }}>
          <Button
            block
            icon={<LogoutOutlined />}
            onClick={() => {
              setDrawerOpen(false);
              onLogout();
            }}
          >
            Đăng xuất
          </Button>
        </div>
      </Drawer>
    </header>
  );
}
