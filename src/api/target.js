import {
  assertDemoDeletable,
  rememberCreated,
  rememberTargetCheckBefore,
} from "../demo/demoMode";
import { handleUnauthorizedResponse } from "./authSession";

const BASE_URL = "";

async function request(path, options, fallbackMessage) {
  const response = await fetch(`${BASE_URL}/api${path}`, {
    credentials: "include",
    ...options,
  });

  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    let message = fallbackMessage;
    try {
      const data = await response.json();
      // 서버 에러 응답(ProblemDetail)은 사용자용 문구를 detail에 담는다
      if (data?.detail) message = data.detail;
    } catch {
      // 본문이 JSON이 아니면 기본 메시지 사용
    }
    throw new Error(message);
  }

  if (response.status === 204) return null;
  return await response.json();
}

// 진행 중인 목표 목록 (checkedToday 포함)
export function getTargets() {
  return request("/targets", { method: "GET" }, "목표를 불러오지 못했어요.");
}

// 목표 추가 (오늘부터 시작)
export async function createTarget(title) {
  const created = await request(
    "/targets",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    },
    "목표를 추가하지 못했어요.",
  );
  // 시연 모드면 "시연 종료" 때 지울 수 있게 기억한다
  rememberCreated("target", created?.targetId);
  return created;
}

// 목표 삭제 (오늘 만든 목표는 삭제, 이전에 만든 목표는 오늘부로 종료)
export async function deleteTarget(targetId) {
  assertDemoDeletable("target", targetId);
  return request(`/targets/${targetId}`, { method: "DELETE" }, "목표를 삭제하지 못했어요.");
}

// 날짜별 체크 / 체크 해제 (date: YYYY-MM-DD)
export function checkTarget(targetId, date) {
  rememberTargetCheckBefore(targetId, date, true);
  return request(
    `/targets/${targetId}/checks/${encodeURIComponent(date)}`,
    { method: "PUT" },
    "체크하지 못했어요.",
  );
}

export function uncheckTarget(targetId, date) {
  rememberTargetCheckBefore(targetId, date, false);
  return request(
    `/targets/${targetId}/checks/${encodeURIComponent(date)}`,
    { method: "DELETE" },
    "체크를 해제하지 못했어요.",
  );
}

// 달성률 (기간 생략 시 목표 시작일 ~ 오늘)
export function getTargetAchievement(targetId) {
  return request(
    `/targets/${targetId}/achievement`,
    { method: "GET" },
    "달성률을 불러오지 못했어요.",
  );
}
