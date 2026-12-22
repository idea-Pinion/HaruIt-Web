// 전역 테마 상태와 저장소 키. App.tsx에서 분리해 React Fast Refresh 규칙(컴포넌트 파일은 컴포넌트만 export)을 지킨다
export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "haruit_theme";
export const THEME_CHANGE_EVENT = "haruit:theme-change";

export function getSavedTheme(): ThemeMode {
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
