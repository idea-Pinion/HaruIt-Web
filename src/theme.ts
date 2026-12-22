// 전역 테마 상태와 저장소 키. App.tsx에서 분리해 React Fast Refresh 규칙(컴포넌트 파일은 컴포넌트만 export)을 지킨다
export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "haruit_theme";
export const THEME_CHANGE_EVENT = "haruit:theme-change";

export function getSavedTheme(): ThemeMode {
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

export function applyThemeToDocument(theme: ThemeMode) {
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
