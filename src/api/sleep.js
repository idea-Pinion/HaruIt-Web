const BASE_URL = "";

// 1. 주간 수면 기록 조회
export async function getSleepRecords(weekStart) {
  const response = await fetch(
    `${BASE_URL}/api/records/sleep?weekStart=${encodeURIComponent(weekStart)}`,
    {
      method: "GET",
      credentials: "include",
    },
  );

  if (!response.ok) {
    throw new Error("수면 기록을 불러오지 못했어요.");
  }

  return await response.json();
}

// 2. 수면 기록 추가
export async function createSleepRecord({ bedTime, wakeTime }) {
  const response = await fetch(`${BASE_URL}/api/records/sleep`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      bedTime,
      wakeTime,
    }),
  });

  if (!response.ok) {
    throw new Error("수면 기록 추가에 실패했어요.");
  }

  return await response.json();
}

// 3. 수면 기록 삭제
export async function deleteSleepRecord(recordId) {
  const response = await fetch(`${BASE_URL}/api/records/sleep/${recordId}`, {
    method: "DELETE",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("수면 기록 삭제에 실패했어요.");
  }

  return true;
}
