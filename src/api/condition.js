const BASE_URL = "";

// 1. 주간 컨디션 기록 조회
export async function getConditionRecords(weekStart) {
  const query = `?weekStart=${encodeURIComponent(weekStart)}`;
  const response = await fetch(`${BASE_URL}/api/records/condition${query}`, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("컨디션 기록을 불러오지 못했어요.");
  }

  return await response.json();
}

// 2. 컨디션 기록 저장
export async function createConditionRecord({ recordDate, score, memo }) {
  const response = await fetch(`${BASE_URL}/api/records/condition`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ recordDate, score, memo }),
  });

  if (!response.ok) {
    throw new Error("컨디션 기록 저장에 실패했어요.");
  }

  return await response.json();
}

// 3. 컨디션 기록 삭제
export async function deleteConditionRecord(recordId) {
  const response = await fetch(
    `${BASE_URL}/api/records/condition/${recordId}`,
    {
      method: "DELETE",
      credentials: "include",
    },
  );

  if (!response.ok) {
    throw new Error("컨디션 기록 삭제에 실패했어요.");
  }

  return true;
}

// 4. 컨디션 기록 수정
export async function updateConditionRecord(
  recordId,
  { recordDate, score, memo },
) {
  const response = await fetch(
    `${BASE_URL}/api/records/condition/${recordId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ recordDate, score, memo }),
    },
  );

  if (!response.ok) {
    throw new Error("컨디션 기록 수정에 실패했어요.");
  }

  return await response.json();
}
