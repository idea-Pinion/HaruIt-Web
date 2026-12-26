import { handleUnauthorizedResponse } from "./authSession";

const BASE_URL = "";

// 오늘 밤 수면 계획: 목표 취침 시각, 카페인 마감 시각, 잠들 때 몸에 남을 카페인 예측
export async function getSleepPlan() {
  const response = await fetch(`${BASE_URL}/api/plan/sleep`, {
    method: "GET",
    credentials: "include",
  });

  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("오늘 밤 수면 계획을 불러오지 못했어요.");
  }

  return await response.json();
}
