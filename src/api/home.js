import { handleUnauthorizedResponse } from "./authSession";

const BASE_URL = "";

// 1. 홈 AI/오늘의 메시지 조회
export async function getHomeMessage() {
  const response = await fetch(`${BASE_URL}/api/home/message`, {
    method: "GET",
    credentials: "include",
  });

  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("홈 메시지를 불러오지 못했어요.");
  }

  return await response.json();
}

// 2. 특정 날짜의 일별 요약 및 기록 조회
export async function getDailySummary(date) {
  const response = await fetch(
    `${BASE_URL}/api/daily/${encodeURIComponent(date)}`,
    {
      method: "GET",
      credentials: "include",
    },
  );

  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("일별 요약 정보를 불러오지 못했어요.");
  }

  return await response.json();
}

// 3. 특정 날짜의 일별 데이터 수정
export async function updateDailySummary(date, payload) {
  const response = await fetch(
    `${BASE_URL}/api/daily/${encodeURIComponent(date)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(payload),
    },
  );

  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("일별 정보를 수정하지 못했어요.");
  }

  return await response.json();
}
