const BASE_URL = "";

// 1. 주간 카페인 기록 조회
export async function getCaffeineRecords(weekStart) {
  const response = await fetch(
    `${BASE_URL}/api/records/caffeine?weekStart=${encodeURIComponent(weekStart)}`,
    {
      method: "GET",
      credentials: "include",
    },
  );

  if (!response.ok) {
    throw new Error("카페인 기록을 불러오지 못했어요.");
  }

  return await response.json();
}

// 2. 카페인 기록 추가
export async function createCaffeineRecord({ itemId, intakeAt }) {
  const response = await fetch(`${BASE_URL}/api/records/caffeine`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      itemId,
      intakeAt,
    }),
  });

  if (!response.ok) {
    throw new Error("카페인 기록 추가에 실패했어요.");
  }

  return await response.json();
}

// 3. 카페인 기록 삭제
export async function deleteCaffeineRecord(recordId) {
  const response = await fetch(`${BASE_URL}/api/records/caffeine/${recordId}`, {
    method: "DELETE",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("카페인 기록 삭제에 실패했어요.");
  }

  return true;
}

// 4. 카페인 음료/아이템 목록 조회
export async function getCaffeineItems() {
  const response = await fetch(`${BASE_URL}/api/records/caffeine/items`, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("음료 목록을 불러오지 못했어요.");
  }

  return await response.json();
}
