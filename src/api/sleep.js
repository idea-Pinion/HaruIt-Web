import { handleUnauthorizedResponse } from "./authSession";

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
    throw new Error("수면 기록 추가에 실패했어요.");
  }

  return await response.json();
}

export async function deleteSleepRecord(recordId) {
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
