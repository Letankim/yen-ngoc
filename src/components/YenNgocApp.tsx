"use client";

import React, { useCallback, useMemo, useState } from "react";
import { App as AntdApp, Spin } from "antd";
import AppHeader from "@/components/AppHeader";
import DashboardView from "@/components/DashboardView";
import StudyWorkspace from "@/components/StudyWorkspace";
import MockExamView from "@/components/MockExamView";
import ExamReviewView from "@/components/ExamReviewView";
import WrongReviewView from "@/components/WrongReviewView";
import LoginView from "@/components/LoginView";
import { ALL_QUESTIONS } from "@/data/subjects";
import { computeStats, useQuizProgress } from "@/lib/storage";
import type {
  AppView,
  AuthUser,
  ExamRecord,
  FilterStatus,
  ProgressStore,
  SubjectId,
} from "@/types/quiz";

interface YenNgocAppProps {
  initialUser: AuthUser | null;
  initialProgress: ProgressStore | null;
}

export default function YenNgocApp({ initialUser, initialProgress }: YenNgocAppProps) {
  const { message } = AntdApp.useApp();

  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [seedProgress, setSeedProgress] = useState<ProgressStore | null>(initialProgress);

  const [activeView, setActiveView] = useState<AppView>("dashboard");
  const [activeSubject, setActiveSubject] = useState<SubjectId>("gpsl");
  const [studyStatus, setStudyStatus] = useState<FilterStatus>("all");
  const [studyChapter, setStudyChapter] = useState<string>("ALL");
  const [selectedExamRecord, setSelectedExamRecord] = useState<ExamRecord | null>(null);

  const handleSyncCompleted = useCallback(
    ({ mergedQuestions, mergedExams }: { mergedQuestions: number; mergedExams: number }) => {
      const parts: string[] = [];
      if (mergedQuestions > 0) parts.push(`${mergedQuestions} câu hỏi`);
      if (mergedExams > 0) parts.push(`${mergedExams} bài thi thử`);
      if (parts.length > 0) {
        message.success(`Đã tự động đồng bộ ${parts.join(" và ")} từ máy lên tài khoản!`);
      }
    },
    [message]
  );

  const handleSaveError = useCallback(
    (msg: string) => {
      message.error(msg);
    },
    [message]
  );

  const {
    store,
    loading: progressLoading,
    recordAnswer,
    toggleBookmark,
    clearQuestionAttempt,
    saveExamResult,
    resetSubjectProgress,
  } = useQuizProgress(user, seedProgress, handleSyncCompleted, handleSaveError);

  const totalWrong = useMemo(
    () => computeStats(ALL_QUESTIONS, store.questions).wrong,
    [store.questions]
  );

  const handleOpenStudy = (
    subjectId: SubjectId,
    options?: { status?: FilterStatus; chapter?: string }
  ) => {
    setActiveSubject(subjectId);
    setStudyStatus(options?.status ?? "all");
    setStudyChapter(options?.chapter ?? "ALL");
    setActiveView("study");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenExam = (subjectId: SubjectId) => {
    setActiveSubject(subjectId);
    setActiveView("exam");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenExamReview = (record: ExamRecord) => {
    setSelectedExamRecord(record);
    setActiveSubject(record.subjectId);
    setActiveView("exam-review");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleReviewAllWrong = () => {
    setActiveView("wrong-review");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout
    }
    setSeedProgress(null);
    setUser(null);
    setActiveView("dashboard");
    setSelectedExamRecord(null);
    message.info("Đã đăng xuất khỏi tài khoản.");
  };

  if (!user) {
    return (
      <LoginView
        onLoginSuccess={(loggedInUser, loginProgress) => {
          setSeedProgress(loginProgress ?? null);
          setUser(loggedInUser);
          setActiveView("dashboard");
          message.success(`Xin chào ${loggedInUser.displayName}!`);
        }}
      />
    );
  }

  if (progressLoading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          background: "#F3F5F8",
        }}
      >
        <Spin size="large" />
        <span style={{ fontSize: 13, color: "#64748B" }}>
          Đang tải tiến độ học tập...
        </span>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <AppHeader
        user={user}
        activeView={activeView === "exam-review" ? "dashboard" : activeView}
        activeSubject={activeSubject}
        totalWrong={totalWrong}
        onNavigateDashboard={() => setActiveView("dashboard")}
        onSelectSubject={(subj, mode) => {
          if (mode === "exam") {
            handleOpenExam(subj);
          } else {
            handleOpenStudy(subj, { status: "all", chapter: "ALL" });
          }
        }}
        onReviewAllWrong={handleReviewAllWrong}
        onLogout={handleLogout}
      />

      <main style={{ flex: 1 }}>
        {activeView === "dashboard" && (
          <DashboardView
            user={user}
            store={store}
            onOpenStudy={handleOpenStudy}
            onOpenExam={handleOpenExam}
            onOpenExamReview={handleOpenExamReview}
          />
        )}

        {activeView === "study" && (
          <StudyWorkspace
            subjectId={activeSubject}
            store={store}
            initialStatus={studyStatus}
            initialChapter={studyChapter}
            onRecordAnswer={recordAnswer}
            onToggleBookmark={toggleBookmark}
            onClearQuestionAttempt={clearQuestionAttempt}
            onResetSubject={resetSubjectProgress}
            onSwitchToExam={() => handleOpenExam(activeSubject)}
          />
        )}

        {activeView === "exam" && (
          <MockExamView
            subjectId={activeSubject}
            onChangeSubject={setActiveSubject}
            onSaveExamResult={saveExamResult}
            onBackToStudy={() => handleOpenStudy(activeSubject, { status: "all" })}
            onReviewWrong={() => handleOpenStudy(activeSubject, { status: "wrong" })}
          />
        )}

        {activeView === "exam-review" && selectedExamRecord && (
          <ExamReviewView
            record={selectedExamRecord}
            onBack={() => setActiveView("dashboard")}
            onRetakeExam={(subj) => handleOpenExam(subj)}
            onReviewWrong={(subj) => handleOpenStudy(subj, { status: "wrong" })}
          />
        )}

        {activeView === "wrong-review" && (
          <WrongReviewView
            store={store}
            onRecordAnswer={recordAnswer}
            onToggleBookmark={toggleBookmark}
            onBackDashboard={() => setActiveView("dashboard")}
          />
        )}
      </main>

      <footer
        style={{
          borderTop: "1px solid #D8E0EA",
          background: "#FFFFFF",
          padding: "14px 16px",
          textAlign: "center",
          fontSize: 12.5,
          color: "#64748B",
        }}
      >
        <strong>🐝 Ong dò dẽ</strong> · Hệ thống Ôn thi Trắc nghiệm
      </footer>
    </div>
  );
}
