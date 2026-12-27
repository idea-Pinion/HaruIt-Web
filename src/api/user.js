import { clearAuthSession, handleUnauthorizedResponse } from "./authSession";
import { rememberProfileBefore } from "../demo/demoMode";

const BASE_URL = "";

async function parseResponse(response, fallbackMessage) {
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    let detail = "";
    try {
      const data = await response.json();
      // 서버 에러 응답(ProblemDetail)은 사용자용 문구를 detail에 담는다
      detail = data?.detail || data?.message || "";
    } catch {
      // 본문이 JSON이 아닐 수 있음
    }
    throw new Error(detail || fallbackMessage);
  }

  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export async function getMyProfile() {
  const response = await fetch(`${BASE_URL}/api/users/me`, {
    method: "GET",
    credentials: "include",
  });
  return parseResponse(response, "내 정보를 불러오지 못했어요.");
}

export async function updateMyProfile(payload = {}) {
  // 시연 모드: 바꾸기 전 닉네임을 남겨 시연 종료 때 되돌린다
  await rememberProfileBefore();
  const normalizedPayload = {
    ...payload,
    nickname: payload.nickname ?? payload.name,
  };
  delete normalizedPayload.name;

  const response = await fetch(`${BASE_URL}/api/users/me`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(normalizedPayload),
  });
  return parseResponse(response, "내 정보 수정에 실패했어요.");
}

export async function deleteMyAccount() {
  const response = await fetch(`${BASE_URL}/api/users/me`, {
    method: "DELETE",
    credentials: "include",
  });
  await parseResponse(response, "회원 탈퇴에 실패했어요.");
  clearAuthSession();
  return true;
}

export async function changeMyPassword(payload) {
  const response = await fetch(`${BASE_URL}/api/users/me/password`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  await parseResponse(response, "비밀번호 변경에 실패했어요.");
  return true;
}

export async function getSleepSettings() {
  const response = await fetch(`${BASE_URL}/api/users/me/settings/sleep`, {
    method: "GET",
    credentials: "include",
  });
  return parseResponse(response, "수면 설정을 불러오지 못했어요.");
}

export async function updateSleepSettings(payload) {
  const response = await fetch(`${BASE_URL}/api/users/me/settings/sleep`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return parseResponse(response, "수면 설정 저장에 실패했어요.");
}

export async function deleteMyWeight() {
  const response = await fetch(`${BASE_URL}/api/users/me/weight`, {
    method: "DELETE",
    credentials: "include",
  });
  await parseResponse(response, "체중 정보 삭제에 실패했어요.");
  return true;
}
