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

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageKey>("login");

  const handleNavigate = (target: string) => {
    setCurrentPage(target as PageKey);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentPage]);

  switch (currentPage) {
    case "login":
      return (
        <LoginPage
          onNavigate={handleNavigate}
          onLogin={() => handleNavigate("main")}
          onLoginSuccess={() => handleNavigate("main")}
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
      return <MainPage onNavigate={handleNavigate} />;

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
      return <MyPage onNavigate={handleNavigate} />;

    default:
      return <MainPage onNavigate={handleNavigate} />;
  }
}
