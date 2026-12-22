import { handleUnauthorizedResponse } from "./authSession";
import { rememberCreated } from "../demo/demoMode";

const BASE_URL = "";

export async function getConditionRecords(weekStart) {
  const query = `?weekStart=${encodeURIComponent(weekStart)}`;
  const response = await fetch(`${BASE_URL}/api/records/condition${query}`, {
    method: "GET",
    credentials: "include",
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("컨디션 기록을 불러오지 못했어요.");
  }

  return await response.json();
}

export async function createConditionRecord({ recordDate, score, memo }) {
  const response = await fetch(`${BASE_URL}/api/records/condition`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ recordDate, score, memo }),
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("컨디션 기록 저장에 실패했어요.");
  }

  const created = await response.json();
  rememberCreated("condition", created?.recordId);
  return created;
}

export async function deleteConditionRecord(recordId) {
  const response = await fetch(
    `${BASE_URL}/api/records/condition/${recordId}`,
    {
      method: "DELETE",
      credentials: "include",
    },
  );
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("컨디션 기록 삭제에 실패했어요.");
  }

  return true;
}

export async function updateConditionRecord(
  recordId,
  { recordDate, score, memo },
) {
  const response = await fetch(
    `${BASE_URL}/api/records/condition/${recordId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ recordDate, score, memo }),
    },
  );
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("컨디션 기록 수정에 실패했어요.");
  }

  return await response.json();
}
