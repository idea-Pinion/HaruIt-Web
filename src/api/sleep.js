import { handleUnauthorizedResponse } from "./authSession";
import { assertDemoDeletable, rememberCreated } from "../demo/demoMode";

const BASE_URL = "";

export async function getSleepRecords(weekStart) {
  const response = await fetch(
    `${BASE_URL}/api/records/sleep?weekStart=${encodeURIComponent(weekStart)}`,
    {
      method: "GET",
      credentials: "include",
    },
  );
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("수면 기록을 불러오지 못했어요.");
  }

  return await response.json();
}

export async function createSleepRecord({ bedTime, wakeTime }) {
  const response = await fetch(`${BASE_URL}/api/records/sleep`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ bedTime, wakeTime }),
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    // 화면에서 원인별 안내를 할 수 있게 상태 코드와 서버 에러 코드(R002 미래 시각, R004 겹침 등)를 싣는다
    const data = await response.json().catch(() => null);
    const error = new Error(data?.detail || "수면 기록 추가에 실패했어요.");
    error.status = response.status;
    error.data = data;
    throw error;
  }

  const created = await response.json();
  rememberCreated("sleep", created?.recordId);
  markRecentSleep(created?.sleepDate);
  return created;
}

// 방금 기록한 수면 날짜를 잠시 기억해 리포트 그래프에서 그 날을 강조한다 (10분)
const RECENT_SLEEP_KEY = "haruit_recent_sleep";
const RECENT_SLEEP_TTL_MS = 10 * 60 * 1000;

function markRecentSleep(sleepDate) {
  if (!sleepDate) return;
  try {
    sessionStorage.setItem(
      RECENT_SLEEP_KEY,
      JSON.stringify({ date: sleepDate, at: Date.now() }),
    );
  } catch {
    // 스토리지 접근 불가 시 무시
  }
}

export function getRecentSleepDate() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(RECENT_SLEEP_KEY) || "null");
    if (!saved || Date.now() - saved.at > RECENT_SLEEP_TTL_MS) return null;
    return saved.date;
  } catch {
    return null;
  }
}

export async function deleteSleepRecord(recordId) {
  assertDemoDeletable("sleep", recordId);
  const response = await fetch(`${BASE_URL}/api/records/sleep/${recordId}`, {
    method: "DELETE",
    credentials: "include",
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("수면 기록 삭제에 실패했어요.");
  }

  return true;
}
