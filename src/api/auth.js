import { clearAuthSession } from "./authSession";

const BASE_URL = "";

async function parseAuthResponse(response, fallbackMessage) {
  const rawText = await response.text();
  let data = null;

  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = rawText;
    }
  }

  if (!response.ok) {
    const detail =
      typeof data === "string"
        ? data.trim()
        : data?.detail || data?.message || data?.title || data?.error || "";
    const error = new Error(
      detail ? `${fallbackMessage} (${detail})` : fallbackMessage,
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export async function sendEmailCode(payload) {
  const body =
    typeof payload === "string"
      ? { email: payload, purpose: "signup" }
      : payload;

  const response = await fetch(`${BASE_URL}/api/auth/email/send-code`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  return parseAuthResponse(response, "인증번호 전송에 실패했어요.");
}

export async function verifyEmailCode(payload) {
  const response = await fetch(`${BASE_URL}/api/auth/email/verify-code`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  return parseAuthResponse(response, "인증번호 확인에 실패했어요.");
}

export async function signup(payload) {
  const response = await fetch(`${BASE_URL}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  return parseAuthResponse(response, "회원가입에 실패했어요.");
}

export async function login(emailOrPayload, password) {
  const body =
    typeof emailOrPayload === "string"
      ? { email: emailOrPayload, password }
      : emailOrPayload;

  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  return parseAuthResponse(response, "로그인에 실패했어요.");
}

export async function logout() {
  try {
    const response = await fetch(`${BASE_URL}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    });

    return await parseAuthResponse(response, "로그아웃에 실패했어요.");
  } finally {
    clearAuthSession();
  }
}
