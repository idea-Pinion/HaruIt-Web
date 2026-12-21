export const AUTH_STORAGE_KEY = "haruit_logged_in";
export const UNAUTHORIZED_EVENT = "haruit:unauthorized";

export function clearAuthSession() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // 스토리지 접근 불가 시 무시
  }
}

export function notifyUnauthorized() {
  clearAuthSession();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }
}

export async function handleUnauthorizedResponse(
  response: Response,
): Promise<Response> {
  if (response.status === 401) {
    notifyUnauthorized();
  }
  return response;
}
