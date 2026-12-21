import { handleUnauthorizedResponse } from "./authSession";

const BASE_URL = "";

export async function getWeeklyReport(weekStart) {
  const query = weekStart ? `?weekStart=${encodeURIComponent(weekStart)}` : "";
  const response = await fetch(`${BASE_URL}/api/report/weekly${query}`, {
    method: "GET",
    credentials: "include",
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("주간 리포트 데이터를 불러오지 못했어요.");
  }

  return await response.json();
}

export async function getWeeklyReportComment(weekStart) {
  const query = weekStart ? `?weekStart=${encodeURIComponent(weekStart)}` : "";
  const response = await fetch(
    `${BASE_URL}/api/report/weekly/comment${query}`,
    {
      method: "GET",
      credentials: "include",
    },
  );
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("주간 리포트 코멘트를 불러오지 못했어요.");
  }

  return await response.json();
}

export async function getRangeReport(from, to) {
  const query = `?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
  const response = await fetch(`${BASE_URL}/api/report/range${query}`, {
    method: "GET",
    credentials: "include",
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("기간별 리포트 데이터를 불러오지 못했어요.");
  }

  return await response.json();
}

export async function getLifetimeReport() {
  const response = await fetch(`${BASE_URL}/api/report/lifetime`, {
    method: "GET",
    credentials: "include",
  });
  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    throw new Error("전체 누적 리포트 데이터를 불러오지 못했어요.");
  }

  return await response.json();
}
