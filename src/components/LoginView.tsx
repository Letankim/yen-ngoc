"use client";

import React, { useEffect, useState } from "react";
import { Button, Form, Input } from "antd";
import {
  CloudSyncOutlined,
  ExclamationCircleOutlined,
  LockOutlined,
  LoginOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { readUnsyncedLocalData, type LocalDataSummary } from "@/lib/storage";
import type { AuthUser, ProgressStore } from "@/types/quiz";

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser, initialProgress?: ProgressStore) => void;
}

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [localPreview, setLocalPreview] = useState<LocalDataSummary | null>(null);

  useEffect(() => {
    setLocalPreview(readUnsyncedLocalData());
  }, []);

  const handleFinish = async (values: { username: string; password: string }) => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: values.username.trim(),
          password: values.password,
        }),
      });
      const data = (await res.json()) as {
        user?: AuthUser;
        progress?: ProgressStore;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setErrorMsg(data.error ?? "Đăng nhập thất bại. Vui lòng kiểm tra lại.");
        return;
      }
      onLoginSuccess(data.user, data.progress);
    } catch {
      setErrorMsg("Không thể kết nối. Vui lòng kiểm tra mạng và thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F3F5F8",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px 14px",
      }}
    >
      <div
        className="yn-panel"
        style={{
          width: "100%",
          maxWidth: 400,
          padding: "28px 26px 24px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 18,
            paddingBottom: 14,
            borderBottom: "1px solid #E7ECF2",
          }}
        >
          <span className="yn-brand-mark" style={{ fontSize: 28 }} aria-hidden="true">
            🐝
          </span>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#0F172A", lineHeight: 1.2 }}>
              Ong dò dẽ
            </div>
            <div style={{ fontSize: 12.5, color: "#64748B", marginTop: 2 }}>
              Hệ thống Ôn thi Trắc nghiệm
            </div>
          </div>
        </div>

        <h1
          style={{
            margin: "0 0 4px",
            fontSize: 17,
            fontWeight: 700,
            color: "#0F172A",
          }}
        >
          Đăng nhập
        </h1>
        <p style={{ margin: "0 0 18px", fontSize: 13, color: "#475569", lineHeight: 1.5 }}>
          Đăng nhập để lưu và đồng bộ tiến độ học tập trên mọi thiết bị.
        </p>

        {localPreview && (
          <div className="yn-feedback-box is-neutral" style={{ marginTop: 0, marginBottom: 16 }}>
            <div className="yn-feedback-title" style={{ color: "#143D60", fontSize: 13 }}>
              <CloudSyncOutlined />
              <span>Phát hiện dữ liệu học trên máy này</span>
            </div>
            <div className="yn-feedback-body" style={{ fontSize: 12.5 }}>
              Có <strong>{localPreview.questionCount} câu hỏi</strong>
              {localPreview.examCount > 0 ? (
                <>
                  {" "}
                  và <strong>{localPreview.examCount} bài thi thử</strong>
                </>
              ) : null}{" "}
              chưa đồng bộ. Hệ thống sẽ tự động lưu lên tài khoản ngay sau khi bạn đăng nhập.
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="yn-feedback-box is-wrong" style={{ marginTop: 0, marginBottom: 16 }}>
            <div className="yn-feedback-title" style={{ fontSize: 13, marginBottom: 0 }}>
              <ExclamationCircleOutlined />
              <span>{errorMsg}</span>
            </div>
          </div>
        )}

        <Form
          layout="vertical"
          onFinish={handleFinish}
          requiredMark={false}
          autoComplete="on"
        >
          <Form.Item
            label={<span style={{ fontWeight: 600, color: "#0F172A" }}>Tên đăng nhập</span>}
            name="username"
            rules={[{ required: true, message: "Vui lòng nhập tên đăng nhập" }]}
            style={{ marginBottom: 14 }}
          >
            <Input
              prefix={<UserOutlined style={{ color: "#94A3B8" }} />}
              placeholder="Nhập tên đăng nhập"
              size="large"
              autoCapitalize="none"
              autoCorrect="off"
            />
          </Form.Item>

          <Form.Item
            label={<span style={{ fontWeight: 600, color: "#0F172A" }}>Mật khẩu</span>}
            name="password"
            rules={[{ required: true, message: "Vui lòng nhập mật khẩu" }]}
            style={{ marginBottom: 18 }}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: "#94A3B8" }} />}
              placeholder="Nhập mật khẩu"
              size="large"
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0 }}>
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={submitting}
              icon={<LoginOutlined />}
            >
              Đăng nhập
            </Button>
          </Form.Item>
        </Form>
      </div>

      <div style={{ marginTop: 16, fontSize: 12, color: "#64748B", textAlign: "center" }}>
        🐝 Ong dò dẽ · Hệ thống Ôn thi Trắc nghiệm
      </div>
    </div>
  );
}
