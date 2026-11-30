"use client";

import React, { useState } from "react";
import { Button, Drawer, Menu } from "antd";
import {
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
          <div className="yn-brand-mark">YN</div>
          <div>
            <div className="yn-brand-title">Yến Ngọc</div>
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
            <div className="yn-brand-mark" style={{ width: 26, height: 26, fontSize: 11 }}>
              YN
            </div>
            <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>Yến Ngọc</span>
          </div>
        }
        placement="right"
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        width={260}
      >
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          style={{ borderInlineEnd: "none" }}
          items={navItems.map((it) => ({
            key: it.key,
            icon: it.icon,
            label: it.label,
            onClick: it.onClick,
          }))}
        />
      </Drawer>
    </header>
  );
}
