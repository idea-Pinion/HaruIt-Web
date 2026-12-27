import { handleUnauthorizedResponse } from "./authSession";
import { assertDemoDeletable, rememberCreated } from "../demo/demoMode";

const BASE_URL = "";

export async function getCaffeineRecords(weekStart) {
  const response = await fetch(
    `${BASE_URL}/api/records/caffeine?weekStart=${encodeURIComponent(weekStart)}`,
    {
      method: "GET",
      credentials: "include",
    },
  );
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("카페인 기록을 불러오지 못했어요.");
  }

  return await response.json();
}

export async function createCaffeineRecord({ itemId, intakeAt }) {
  const response = await fetch(`${BASE_URL}/api/records/caffeine`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ itemId, intakeAt }),
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("카페인 기록 추가에 실패했어요.");
  }

  const created = await response.json();
  rememberCreated("caffeine", created?.recordId);
  return created;
}

export async function deleteCaffeineRecord(recordId) {
  assertDemoDeletable("caffeine", recordId);
  const response = await fetch(`${BASE_URL}/api/records/caffeine/${recordId}`, {
    method: "DELETE",
    credentials: "include",
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("카페인 기록 삭제에 실패했어요.");
  }

  return true;
}

export async function getCaffeineItems() {
  const response = await fetch(`${BASE_URL}/api/records/caffeine/items`, {
    method: "GET",
    credentials: "include",
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("음료 목록을 불러오지 못했어요.");
  }

  return await response.json();
}

// 지금 이 음료를 마시면 목표 취침 시각에 몸에 얼마나 남는지 (반감기 5시간 기준, 서버 계산)
export async function getCaffeineForecast(itemId) {
  const response = await fetch(
    `${BASE_URL}/api/records/caffeine/forecast?itemId=${encodeURIComponent(itemId)}`,
    {
      method: "GET",
      credentials: "include",
    },
  );
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("잔류량 예측을 불러오지 못했어요.");
  }

  return await response.json();
}
