"use client";

import React, { useState } from "react";
import { Button, Drawer } from "antd";
import {
  CloseOutlined,
  DashboardOutlined,
  ExclamationCircleOutlined,
  FileDoneOutlined,
  MenuOutlined,
  MedicineBoxOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import type { AppView, SubjectId } from "@/types/quiz";

interface AppHeaderProps {
  activeView: AppView;
  activeSubject: SubjectId;
  totalWrong: number;
  onNavigateDashboard: () => void;
  onSelectSubject: (subjectId: SubjectId, mode?: "study" | "exam") => void;
  onReviewAllWrong: () => void;
}

export default function AppHeader({
  activeView,
  activeSubject,
  totalWrong,
  onNavigateDashboard,
  onSelectSubject,
  onReviewAllWrong,
}: AppHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const selectedKey =
    activeView === "dashboard"
      ? "dashboard"
      : activeView === "exam"
      ? `exam-${activeSubject}`
      : `study-${activeSubject}`;

  const navItems = [
    {
      key: "dashboard",
      icon: <DashboardOutlined />,
      label: "Tổng quan",
      onClick: () => {
        onNavigateDashboard();
        setDrawerOpen(false);
      },
    },
    {
      key: "study-gpsl",
      icon: <MedicineBoxOutlined />,
      label: "Giải phẫu – Sinh lý",
      onClick: () => {
        onSelectSubject("gpsl", "study");
        setDrawerOpen(false);
      },
    },
    {
      key: "study-gdqp",
      icon: <SafetyCertificateOutlined />,
      label: "GDQP – An ninh",
      onClick: () => {
        onSelectSubject("gdqp", "study");
        setDrawerOpen(false);
      },
    },
    {
      key: `exam-${activeSubject}`,
      icon: <FileDoneOutlined />,
      label: "Thi thử",
      onClick: () => {
        onSelectSubject(activeSubject, "exam");
        setDrawerOpen(false);
      },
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
          {navItems.map((item) => {
            const isActive = selectedKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                className={`yn-nav-btn ${isActive ? "is-active" : ""}`}
                onClick={item.onClick}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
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
            <div
              className="yn-brand-mark"
              style={{ width: 28, height: 28, fontSize: 15 }}
              aria-hidden="true"
            >
              🐝
            </div>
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
          },
        }}
      >
        <div className="yn-drawer-nav">
          {navItems.map((it) => {
            const isActive = selectedKey === it.key;
            return (
              <button
                key={it.key}
                type="button"
                className={`yn-drawer-nav-item ${isActive ? "is-active" : ""}`}
                onClick={it.onClick}
              >
                <span className="yn-drawer-nav-icon">{it.icon}</span>
                <span>{it.label}</span>
              </button>
            );
          })}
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
      </Drawer>
    </header>
  );
}
