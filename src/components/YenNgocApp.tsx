"use client";

import React, { useMemo, useState } from "react";
import { Spin } from "antd";
import AppHeader from "@/components/AppHeader";
import DashboardView from "@/components/DashboardView";
import StudyWorkspace from "@/components/StudyWorkspace";
import MockExamView from "@/components/MockExamView";
import ExamReviewView from "@/components/ExamReviewView";
import { ALL_QUESTIONS, ALL_QUESTIONS_BY_SUBJECT } from "@/data/subjects";
import { computeStats, useQuizProgress } from "@/lib/storage";
import type { AppView, ExamRecord, FilterStatus, SubjectId } from "@/types/quiz";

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
  const [selectedExamRecord, setSelectedExamRecord] = useState<ExamRecord | null>(null);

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
          background: "#F3F5F8",
        }}
      >
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <AppHeader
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
      />

      <main style={{ flex: 1 }}>
        {activeView === "dashboard" && (
          <DashboardView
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
