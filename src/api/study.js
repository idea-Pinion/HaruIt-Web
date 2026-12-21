const BASE_URL = "";

// 1. 주간 공부 기록 조회
export async function getStudyRecords(weekStart) {
  const response = await fetch(
    `${BASE_URL}/api/records/study?weekStart=${encodeURIComponent(weekStart)}`,
    {
      method: "GET",
      credentials: "include",
    },
  );

  if (!response.ok) {
    throw new Error("공부 기록을 불러오지 못했어요.");
  }

  return await response.json();
}

// 2. 공부 기록 추가
export async function createStudyRecord({ studyDate, subject, minutes }) {
  const response = await fetch(`${BASE_URL}/api/records/study`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      studyDate,
      subject,
      minutes: Number(minutes),
    }),
  });

  if (!response.ok) {
    throw new Error("공부 기록 추가에 실패했어요.");
  }

  return await response.json();
}

// 3. 공부 기록 삭제
export async function deleteStudyRecord(recordId) {
  const response = await fetch(`${BASE_URL}/api/records/study/${recordId}`, {
    method: "DELETE",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("공부 기록 삭제에 실패했어요.");
  }

  return true;
}
