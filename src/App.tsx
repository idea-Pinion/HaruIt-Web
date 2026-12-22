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

export type ThemeMode = "light" | "dark";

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

const PAGE_STORAGE_KEY = "haruit_current_page";
export const THEME_STORAGE_KEY = "haruit_theme";
export const THEME_CHANGE_EVENT = "haruit:theme-change";

function isLoggedIn(): boolean {
  try {
    return localStorage.getItem(AUTH_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getSavedPage(): PageKey {
  try {
    const saved = localStorage.getItem(PAGE_STORAGE_KEY)?.trim() as PageKey;
    if (saved && VALID_PAGES.includes(saved) && saved !== "login") {
      return saved;
    }
  } catch {
    // 스토리지 접근 불가 시 무시
  }
  return "main";
}

function getSavedTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)?.trim();
    if (saved === "dark" || saved === "light") {
      return saved;
    }
  } catch {
    // 스토리지 접근 불가 시 무시
  }
  return "light";
}

function applyThemeToDocument(theme: ThemeMode) {
  try {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  } catch {
    // DOM 접근 불가 시 무시
  }
}

export function setGlobalTheme(theme: ThemeMode) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // 스토리지 접근 불가 시 무시
  }
  applyThemeToDocument(theme);
  window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: theme }));
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const initial = getSavedTheme();
    applyThemeToDocument(initial);
    return initial;
  });

  const [currentPage, setCurrentPage] = useState<PageKey>(() => {
    if (!isLoggedIn()) {
      return "login";
    }
    return getSavedPage();
  });

  const handleThemeChange = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    setGlobalTheme(nextTheme);
  };

  const handleNavigate = (target: string) => {
    const cleanTarget = target?.trim() as PageKey;
    if (!VALID_PAGES.includes(cleanTarget)) {
      console.warn("알 수 없는 페이지 이동 요청:", target);
      return;
    }

    setCurrentPage(cleanTarget);

    try {
      if (cleanTarget === "login" || cleanTarget === "signup") {
        localStorage.removeItem(PAGE_STORAGE_KEY);
      } else if (isLoggedIn()) {
        localStorage.setItem(PAGE_STORAGE_KEY, cleanTarget);
      }
    } catch {
      // 스토리지 접근 불가 시 무시
    }
  };

  const handleLoginSuccess = () => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, "true");
      localStorage.setItem(PAGE_STORAGE_KEY, "main");
    } catch {
      // 스토리지 접근 불가 시 무시
    }
    setCurrentPage("main");
  };

  const handleLogout = () => {
    clearAuthSession();
    try {
      localStorage.removeItem(PAGE_STORAGE_KEY);
    } catch {
      // 스토리지 접근 불가 시 무시
    }
    setCurrentPage("login");
  };

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    const onThemeChange = (event: Event) => {
      const customEvent = event as CustomEvent<ThemeMode>;
      const next = customEvent.detail ?? getSavedTheme();
      if (next === "dark" || next === "light") {
        setTheme(next);
        applyThemeToDocument(next);
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        const next = getSavedTheme();
        setTheme(next);
        applyThemeToDocument(next);
      }
    };

    window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentPage]);

  useEffect(() => {
    const onUnauthorized = () => {
      clearAuthSession();
      try {
        localStorage.removeItem(PAGE_STORAGE_KEY);
      } catch {
        // 스토리지 접근 불가 시 무시
      }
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
      return (
        <MainPage
          onNavigate={handleNavigate}
          onLogout={handleLogout}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      );

    case "sleep":
      return (
        <SleepPage
          onNavigate={handleNavigate}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      );

    case "study":
      return (
        <StudyPage
          onNavigate={handleNavigate}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      );

    case "life":
      return (
        <LifePage
          onNavigate={handleNavigate}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      );

    case "weekly":
      return (
        <WeeklyPage
          onNavigate={handleNavigate}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      );

    case "last":
      return (
        <LastPage
          onNavigate={handleNavigate}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      );

    case "condition":
      return (
        <ConditionPage
          onNavigate={handleNavigate}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      );

    case "my":
      return (
        <MyPage
          onNavigate={handleNavigate}
          onLogout={handleLogout}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      );

    default:
      return (
        <MainPage
          onNavigate={handleNavigate}
          onLogout={handleLogout}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      );
  }
}
