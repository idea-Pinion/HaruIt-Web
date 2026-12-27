// 전역 테마 상태와 저장소 키. App.tsx에서 분리해 React Fast Refresh 규칙(컴포넌트 파일은 컴포넌트만 export)을 지킨다
export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "haruit_theme";
export const THEME_CHANGE_EVENT = "haruit:theme-change";

// 다크 모드는 메인·마이페이지·로그인에만 스타일이 있고 수면·학습·음료·리포트·과거 기록 페이지에는 없다.
// 페이지마다 테마가 바뀌어 보이지 않게, 모든 페이지에 다크 스타일을 넣기 전까지 라이트 모드로 고정하고 전환 버튼을 숨긴다
export const DARK_MODE_ENABLED = false;

export function getSavedTheme(): ThemeMode {
  if (!DARK_MODE_ENABLED) return "light";

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY)?.trim();
      if (saved === "dark" || saved === "light") {
        return saved;
      }
    }
  } catch {
    // 스토리지 접근 불가 시 무시
  }

  try {
    if (typeof document !== "undefined") {
      const attr = document.documentElement?.dataset?.theme;
      if (attr === "dark" || attr === "light") {
        return attr;
      }
    }
  } catch {
    // DOM 접근 불가 시 무시
  }

  return "light";
}

export function applyThemeToDocument(theme: ThemeMode): void {
  try {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
  } catch {
    // DOM 접근 불가 시 무시
  }
}

export function setGlobalTheme(theme: ThemeMode): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  } catch {
    // 스토리지 접근 불가 시 무시
  }

  applyThemeToDocument(theme);

  try {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<ThemeMode>(THEME_CHANGE_EVENT, { detail: theme }),
      );
    }
  } catch {
    // 이벤트 디스패치 불가 시 무시
  }
}
