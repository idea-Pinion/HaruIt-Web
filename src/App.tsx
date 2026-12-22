import { useEffect, useState } from "react";
import MainPage from "./mainpage.jsx";
import ConditionPage from "./ConditionPage.jsx";
import StudyPage from "./StudyPage.jsx";
import SleepPage from "./SleepPage.jsx";
import LifePage from "./LifePage.jsx";
import WeeklyPage from "./WeeklyPage.jsx";
import LastPage from "./LastPage.jsx";
import MyPage from "./MyPage.jsx";
import LoginPage from "./LoginPage.jsx";
import SignUpPage from "./SignUpPage.jsx";
import {
  applyThemeToDocument,
  getSavedTheme,
  setGlobalTheme,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  type ThemeMode,
} from "./theme";
import { logout } from "./api/auth";
import {
  AUTH_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
  clearAuthSession,
} from "./api/authSession";

type RouteKey =
  | "login"
  | "signup"
  | "record"
  | "condition"
  | "study"
  | "sleep"
  | "life"
  | "weekly"
  | "last"
  | "mypage";

const VALID_ROUTES: RouteKey[] = [
  "login",
  "signup",
  "record",
  "condition",
  "study",
  "sleep",
  "life",
  "weekly",
  "last",
  "mypage",
];

function normalizeRoute(target?: string): RouteKey {
  if (!target) return "record";
  const cleaned = target.replace(/^#?\/?/, "").toLowerCase();
  if (cleaned === "" || cleaned === "home" || cleaned === "main") {
    return "record";
  }
  if (cleaned === "my" || cleaned === "profile" || cleaned === "settings") {
    return "mypage";
  }
  if (cleaned === "register") {
    return "signup";
  }
  if (VALID_ROUTES.includes(cleaned as RouteKey)) {
    return cleaned as RouteKey;
  }
  return "record";
}

const PUBLIC_ROUTES: RouteKey[] = ["login", "signup"];

function isLoggedIn(): boolean {
  try {
    return localStorage.getItem(AUTH_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

// 로그인하지 않았으면 로그인·회원가입 외의 화면은 로그인으로 보낸다
function guardRoute(route: RouteKey): RouteKey {
  if (!isLoggedIn() && !PUBLIC_ROUTES.includes(route)) return "login";
  return route;
}

function getInitialRoute(): RouteKey {
  if (typeof window === "undefined") return "record";
  const params = new URLSearchParams(window.location.search);
  const queryPage = params.get("page");
  if (queryPage) return guardRoute(normalizeRoute(queryPage));
  if (window.location.hash) return guardRoute(normalizeRoute(window.location.hash));
  return guardRoute("record");
}

export default function App() {
  const [route, setRoute] = useState<RouteKey>(() => getInitialRoute());
  const [theme, setTheme] = useState<ThemeMode>(() => getSavedTheme());

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    const handleThemeChange = (event: Event) => {
      const customEvent = event as CustomEvent<ThemeMode>;
      const nextTheme =
        customEvent.detail === "dark" || customEvent.detail === "light"
          ? customEvent.detail
          : getSavedTheme();
      setTheme(nextTheme);
      applyThemeToDocument(nextTheme);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        const nextTheme = getSavedTheme();
        setTheme(nextTheme);
        applyThemeToDocument(nextTheme);
      }
    };

    window.addEventListener(THEME_CHANGE_EVENT, handleThemeChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, handleThemeChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(getInitialRoute());
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get("page") !== route) {
        url.searchParams.set("page", route);
        window.history.replaceState({ route }, "", url.toString());
      }
    } catch {
      // history API 접근 불가 시 무시
    }
  }, [route]);

  const navigate = (target: string, { replace = false } = {}) => {
    const nextRoute = guardRoute(normalizeRoute(target));
    setRoute(nextRoute);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("page", nextRoute);
      if (replace) window.history.replaceState({ route: nextRoute }, "", url.toString());
      else window.history.pushState({ route: nextRoute }, "", url.toString());
    } catch {
      // history API 접근 불가 시 무시
    }
  };

  const handleToggleTheme = (nextTheme?: ThemeMode) => {
    const resolved: ThemeMode =
      nextTheme === "dark" || nextTheme === "light"
        ? nextTheme
        : theme === "dark"
          ? "light"
          : "dark";
    setGlobalTheme(resolved);
    setTheme(resolved);
  };

  const handleLoginSuccess = () => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, "true");
    } catch {
      // 스토리지 접근 불가 시 무시
    }
    navigate("record");
  };

  // 서버 세션까지 끊는다 (실패해도 logout()이 로컬 로그인 표시는 지운다)
  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // 이미 만료된 세션 등은 무시
    }
    navigate("login", { replace: true });
  };

  // API가 401을 받으면(세션 만료) 로그인 화면으로
  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuthSession();
      navigate("login", { replace: true });
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  });

  switch (route) {
    case "login":
      return (
        <LoginPage
          onNavigate={navigate}
          onLoginSuccess={handleLoginSuccess}
          theme={theme}
        />
      );
    case "signup":
      return (
        <SignUpPage
          onNavigate={navigate}
          onSignUpSuccess={() => navigate("login")}
        />
      );
    case "condition":
      return <ConditionPage onNavigate={navigate} />;
    case "study":
      return <StudyPage onNavigate={navigate} />;
    case "sleep":
      return <SleepPage onNavigate={navigate} />;
    case "life":
      return <LifePage onNavigate={navigate} />;
    case "weekly":
      return <WeeklyPage onNavigate={navigate} />;
    case "last":
      return <LastPage onNavigate={navigate} />;
    case "mypage":
      return (
        <MyPage
          onNavigate={navigate}
          onLogout={handleLogout}
          theme={theme}
          onThemeChange={handleToggleTheme}
        />
      );
    case "record":
    default:
      return <MainPage onNavigate={navigate} />;
  }
}
