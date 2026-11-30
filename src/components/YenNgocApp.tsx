"use client";

import React, { useMemo, useState } from "react";
import { Spin } from "antd";
import AppHeader from "@/components/AppHeader";
import DashboardView from "@/components/DashboardView";
import StudyWorkspace from "@/components/StudyWorkspace";
import MockExamView from "@/components/MockExamView";
import { ALL_QUESTIONS, ALL_QUESTIONS_BY_SUBJECT } from "@/data/subjects";
import { computeStats, useQuizProgress } from "@/lib/storage";
import type { AppView, FilterStatus, SubjectId } from "@/types/quiz";

export default function YenNgocApp() {
  const {
    store,
    hydrated,
    recordAnswer,
    toggleBookmark,
    clearQuestionAttempt,
    saveExamResult,
    resetSubjectProgress,
  } = useQuizProgress();

  const [activeView, setActiveView] = useState<AppView>("dashboard");
  const [activeSubject, setActiveSubject] = useState<SubjectId>("gpsl");
  const [studyStatus, setStudyStatus] = useState<FilterStatus>("all");
  const [studyChapter, setStudyChapter] = useState<string>("ALL");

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

  const handleReviewAllWrong = () => {
    const gpslWrong = computeStats(ALL_QUESTIONS_BY_SUBJECT.gpsl, store.questions).wrong;
    const gdqpWrong = computeStats(ALL_QUESTIONS_BY_SUBJECT.gdqp, store.questions).wrong;
    const target: SubjectId =
      activeSubject === "gdqp" && gdqpWrong > 0
        ? "gdqp"
        : gpslWrong > 0
        ? "gpsl"
        : "gdqp";
    handleOpenStudy(target, { status: "wrong", chapter: "ALL" });
  };

  if (!hydrated) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F4F6F9",
        }}
      >
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <AppHeader
        activeView={activeView}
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
      />

      <main style={{ flex: 1 }}>
        {activeView === "dashboard" && (
          <DashboardView
            store={store}
            onOpenStudy={handleOpenStudy}
            onOpenExam={handleOpenExam}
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
          />
        )}
      </main>

      <footer
        style={{
          borderTop: "1px solid #E3E8EF",
          background: "#FFFFFF",
          padding: "16px 20px",
          textAlign: "center",
          fontSize: 12.5,
          color: "#627D98",
        }}
      >
        <strong>Yến Ngọc</strong> — Hệ thống Ôn thi Trắc nghiệm • Giải phẫu – Sinh lý (250 câu) &
        Giáo dục Quốc phòng – An ninh (120 câu)
      </footer>
    </div>
  );
}
