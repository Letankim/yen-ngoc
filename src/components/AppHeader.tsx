"use client";

import React, { useState } from "react";
import { Badge, Button, Drawer, Menu, Space, Tag } from "antd";
import {
  BookOutlined,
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
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: "#FFFFFF",
        borderBottom: "1px solid #E3E8EF",
      }}
    >
      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          padding: "0 20px",
          height: 62,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        {/* Brand */}
        <button
          type="button"
          onClick={onNavigateDashboard}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: "transparent",
            border: "none",
            padding: 0,
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 9,
              background: "#0F3D5E",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: "-0.02em",
              flexShrink: 0,
            }}
          >
            YN
          </div>
          <div style={{ lineHeight: 1.2 }}>
            <div
              style={{
                fontWeight: 700,
                fontSize: 16,
                color: "#102A43",
                letterSpacing: "-0.01em",
              }}
            >
              Yến Ngọc
            </div>
            <div style={{ fontSize: 11.5, color: "#627D98", fontWeight: 500 }}>
              Hệ thống Ôn thi Trắc nghiệm
            </div>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav
          className="yn-desktop-nav"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            flex: 1,
            justifyContent: "center",
          }}
        >
          {navItems.map((item) => {
            const isActive = selectedKey === item.key;
            return (
              <Button
                key={item.key}
                type={isActive ? "primary" : "text"}
                ghost={isActive}
                icon={item.icon}
                onClick={item.onClick}
                style={{
                  borderRadius: 8,
                  fontWeight: isActive ? 600 : 500,
                  background: isActive ? "#EFF6FF" : undefined,
                  borderColor: isActive ? "#BFDBFE" : "transparent",
                  color: isActive ? "#0F3D5E" : "#334E68",
                }}
              >
                {item.label}
              </Button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <Space size={10}>
          {totalWrong > 0 && (
            <Button
              size="middle"
              danger
              type="default"
              icon={<ExclamationCircleOutlined />}
              onClick={onReviewAllWrong}
              className="yn-wrong-pill"
              style={{
                borderRadius: 8,
                background: "#FEF2F2",
                borderColor: "#FECACA",
                color: "#B91C1C",
                fontWeight: 600,
              }}
            >
              <span className="yn-hide-xs">Ôn câu sai</span>
              <Badge
                count={totalWrong}
                color="#DC2626"
                style={{ marginLeft: 6, boxShadow: "none" }}
              />
            </Button>
          )}
          <Tag
            icon={<BookOutlined />}
            style={{
              margin: 0,
              padding: "4px 10px",
              borderRadius: 8,
              background: "#F8FAFC",
              borderColor: "#E3E8EF",
              color: "#334E68",
              fontWeight: 600,
            }}
            className="yn-hide-sm"
          >
            370 câu
          </Tag>
          <Button
            type="text"
            icon={<MenuOutlined style={{ fontSize: 18 }} />}
            onClick={() => setDrawerOpen(true)}
            className="yn-mobile-menu-btn"
            aria-label="Mở menu điều hướng"
          />
        </Space>
      </div>

      <Drawer
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 7,
                background: "#0F3D5E",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: 12,
              }}
            >
              YN
            </div>
            <span style={{ fontWeight: 700, color: "#102A43" }}>Yến Ngọc</span>
          </div>
        }
        placement="right"
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        width={280}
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

      <style jsx global>{`
        .yn-mobile-menu-btn {
          display: none !important;
        }
        @media (max-width: 900px) {
          .yn-desktop-nav {
            display: none !important;
          }
          .yn-mobile-menu-btn {
            display: inline-flex !important;
          }
          .yn-hide-sm {
            display: none !important;
          }
        }
        @media (max-width: 480px) {
          .yn-hide-xs {
            display: none !important;
          }
        }
      `}</style>
    </header>
  );
}
