import { handleUnauthorizedResponse } from "./authSession";
import { assertDemoDeletable, rememberCreated } from "../demo/demoMode";

const BASE_URL = "";

export async function getStudyRecords(weekStart) {
  const response = await fetch(
    `${BASE_URL}/api/records/study?weekStart=${encodeURIComponent(weekStart)}`,
    {
      method: "GET",
      credentials: "include",
    },
  );
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("공부 기록을 불러오지 못했어요.");
  }

  return await response.json();
}

export async function createStudyRecord({ studyDate, subject, minutes }) {
  const response = await fetch(`${BASE_URL}/api/records/study`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      studyDate,
      subject,
      minutes: Number(minutes),
    }),
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("공부 기록 추가에 실패했어요.");
  }

  const created = await response.json();
  rememberCreated("study", created?.recordId);
  return created;
}

export async function deleteStudyRecord(recordId) {
  assertDemoDeletable("study", recordId);
  const response = await fetch(`${BASE_URL}/api/records/study/${recordId}`, {
    method: "DELETE",
    credentials: "include",
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("공부 기록 삭제에 실패했어요.");
  }

  return true;
}
