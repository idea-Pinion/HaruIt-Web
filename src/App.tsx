import { useEffect, useState, type ComponentType } from "react";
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

function getInitialRoute(): RouteKey {
  if (typeof window === "undefined") return "record";
  const params = new URLSearchParams(window.location.search);
  const queryPage = params.get("page");
  if (queryPage) return normalizeRoute(queryPage);
  if (window.location.hash) return normalizeRoute(window.location.hash);
  return "record";
}

function renderJsxPage(
  Component: ComponentType<any>,
  props: Record<string, unknown>,
) {
  return <Component {...props} />;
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

  const navigate = (target: string) => {
    const nextRoute = normalizeRoute(target);
    setRoute(nextRoute);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("page", nextRoute);
      window.history.pushState({ route: nextRoute }, "", url.toString());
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
    navigate("record");
  };

  switch (route) {
    case "login":
      return renderJsxPage(LoginPage, {
        onNavigate: navigate,
        onLoginSuccess: handleLoginSuccess,
        theme,
      });
    case "signup":
      return renderJsxPage(SignUpPage, {
        onNavigate: navigate,
        onSignUpSuccess: handleLoginSuccess,
        theme,
      });
    case "condition":
      return renderJsxPage(ConditionPage, { onNavigate: navigate, theme });
    case "study":
      return renderJsxPage(StudyPage, { onNavigate: navigate, theme });
    case "sleep":
      return renderJsxPage(SleepPage, { onNavigate: navigate, theme });
    case "life":
      return renderJsxPage(LifePage, { onNavigate: navigate, theme });
    case "weekly":
      return renderJsxPage(WeeklyPage, { onNavigate: navigate, theme });
    case "last":
      return renderJsxPage(LastPage, { onNavigate: navigate, theme });
    case "mypage":
      return renderJsxPage(MyPage, {
        onNavigate: navigate,
        theme,
        onToggleTheme: handleToggleTheme,
      });
    case "record":
    default:
      return renderJsxPage(MainPage, { onNavigate: navigate, theme });
  }
}
