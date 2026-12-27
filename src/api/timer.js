import { handleUnauthorizedResponse } from "./authSession";
import { rememberCreated } from "../demo/demoMode";

const BASE_URL = "";

async function request(path, options, fallbackMessage) {
  const response = await fetch(`${BASE_URL}/api${path}`, {
    credentials: "include",
    ...options,
  });

  await handleUnauthorizedResponse(response);

  if (!response.ok) {
    let message = fallbackMessage;
    let code = "";
    try {
      const data = await response.json();
      // 서버 에러 응답(ProblemDetail)은 사용자용 문구를 detail, 에러 코드를 code에 담는다
      if (data?.detail) message = data.detail;
      if (data?.code) code = data.code;
    } catch {
      // 본문이 JSON이 아니면 기본 메시지 사용
    }
    const error = new Error(message);
    error.code = code;
    throw error;
  }

  if (response.status === 204) return null;
  return await response.json();
}

// 진행 중인 타이머 상태 { running, subject, startedAt, elapsedSeconds }
export function getTimer() {
  return request("/timer", { method: "GET" }, "타이머 상태를 불러오지 못했어요.");
}

// 타이머 시작 (서버에 시작 시각이 저장되어 새로고침·다른 기기에서도 이어진다)
export function startTimer(subject) {
  return request(
    "/timer/start",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject }),
    },
    "타이머를 시작하지 못했어요.",
  );
}

// 타이머 정지 → 측정한 시간을 학습 기록으로 저장. 1분 미만이면 저장하지 않고 null
export async function stopTimer() {
  const created = await request("/timer/stop", { method: "POST" }, "타이머를 정지하지 못했어요.");
  if (created?.recordId != null) rememberCreated("study", created.recordId);
  return created;
}
