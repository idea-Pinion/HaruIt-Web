import React, { useState, useEffect } from "react";
import LoginPage from "./LoginPage";
import SignUpPage from "./SignUpPage";
import MainPage from "./mainpage";
import SleepPage from "./SleepPage";
import StudyPage from "./StudyPage";
import LifePage from "./LifePage";
import WeeklyPage from "./WeeklyPage";
import LastPage from "./LastPage";
import ConditionPage from "./ConditionPage";
import MyPage from "./MyPage";
import {
  AUTH_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
  clearAuthSession,
} from "./api/authSession";

type PageKey =
  | "login"
  | "signup"
  | "main"
  | "sleep"
  | "study"
  | "life"
  | "weekly"
  | "last"
  | "condition"
  | "my";

const VALID_PAGES: PageKey[] = [
  "login",
  "signup",
  "main",
  "sleep",
  "study",
  "life",
  "weekly",
  "last",
  "condition",
  "my",
];

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageKey>(() => {
    try {
      return localStorage.getItem(AUTH_STORAGE_KEY) === "true"
        ? "main"
        : "login";
    } catch {
      return "login";
    }
  });

  const handleNavigate = (target: string) => {
    const cleanTarget = target?.trim() as PageKey;
    if (VALID_PAGES.includes(cleanTarget)) {
      setCurrentPage(cleanTarget);
    } else {
      console.warn("알 수 없는 페이지 이동 요청:", target);
    }
  };

  const handleLoginSuccess = () => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, "true");
    } catch {
      // 스토리지 접근 불가 시 무시
    }
    handleNavigate("main");
  };

  const handleLogout = () => {
    clearAuthSession();
    handleNavigate("login");
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentPage]);

  useEffect(() => {
    const onUnauthorized = () => {
      clearAuthSession();
      setCurrentPage("login");
    };

    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    };
  }, []);

  switch (currentPage) {
    case "login":
      return (
        <LoginPage
          onNavigate={handleNavigate}
          onLogin={handleLoginSuccess}
          onLoginSuccess={handleLoginSuccess}
          onGoSignUp={() => handleNavigate("signup")}
        />
      );

    case "signup":
      return (
        <SignUpPage
          onNavigate={handleNavigate}
          onSignUp={() => handleNavigate("login")}
          onSignUpSuccess={() => handleNavigate("login")}
          onGoLogin={() => handleNavigate("login")}
        />
      );

    case "main":
      return <MainPage onNavigate={handleNavigate} onLogout={handleLogout} />;

    case "sleep":
      return <SleepPage onNavigate={handleNavigate} />;

    case "study":
      return <StudyPage onNavigate={handleNavigate} />;

    case "life":
      return <LifePage onNavigate={handleNavigate} />;

    case "weekly":
      return <WeeklyPage onNavigate={handleNavigate} />;

    case "last":
      return <LastPage onNavigate={handleNavigate} />;

    case "condition":
      return <ConditionPage onNavigate={handleNavigate} />;

    case "my":
      return <MyPage onNavigate={handleNavigate} onLogout={handleLogout} />;

    default:
      return <MainPage onNavigate={handleNavigate} onLogout={handleLogout} />;
  }
}
