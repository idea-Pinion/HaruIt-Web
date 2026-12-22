// 부스 시연 모드: 주소 뒤에 ?demo=on 을 붙여 한 번 열면 이 탭에서 켜진다 (?demo=off 로 끔)
// 켜져 있는 동안 새로 만든 기록 id를 기억해 두었다가, "시연 종료"에서 그것만 지운다.
// 시드 데이터나 다른 기록은 건드리지 않는다.

import { handleUnauthorizedResponse } from "../api/authSession";

export type DemoRecordKind = "sleep" | "caffeine" | "study" | "condition";

type CreatedRecord = { kind: DemoRecordKind; id: number };

const FLAG_KEY = "haruit_demo_mode";
const CREATED_KEY = "haruit_demo_created";
export const DEMO_CHANGE_EVENT = "haruit:demo-change";

function notify() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(DEMO_CHANGE_EVENT));
  }
}

function readCreated(): CreatedRecord[] {
  try {
    const raw = sessionStorage.getItem(CREATED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCreated(list: CreatedRecord[]) {
  try {
    sessionStorage.setItem(CREATED_KEY, JSON.stringify(list));
  } catch {
    // 스토리지 접근 불가 시 무시
  }
}

export function isDemoMode(): boolean {
  try {
    return sessionStorage.getItem(FLAG_KEY) === "on";
  } catch {
    return false;
  }
}

// 앱 시작 시 한 번: ?demo=on|off 를 읽어 저장하고 주소에서는 지운다
export function syncDemoModeFromUrl() {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    const value = url.searchParams.get("demo");
    if (value !== "on" && value !== "off") return;

    if (value === "on") sessionStorage.setItem(FLAG_KEY, "on");
    else {
      sessionStorage.removeItem(FLAG_KEY);
      sessionStorage.removeItem(CREATED_KEY);
    }
    url.searchParams.delete("demo");
    window.history.replaceState(window.history.state, "", url.toString());
  } catch {
    // URL·스토리지 접근 불가 시 무시
  }
}

// 기록 생성 API가 성공하면 호출한다. 시연 모드가 아니면 아무것도 하지 않는다
export function rememberCreated(kind: DemoRecordKind, id: unknown) {
  if (!isDemoMode() || typeof id !== "number") return;
  writeCreated([...readCreated(), { kind, id }]);
  notify();
}

export function countCreated(): number {
  return readCreated().length;
}

// 시연 중 만든 기록만 삭제한다. 하나가 실패해도 나머지는 계속 지운다
export async function cleanupDemoRecords(): Promise<{ deleted: number; failed: number }> {
  const list = readCreated();
  const results = await Promise.allSettled(
    list.map(async ({ kind, id }) => {
      const response = await fetch(`/api/records/${kind}/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      // 세션이 만료됐으면 로그인 화면으로 보낸다. 실패한 목록은 남아 있어 다시 로그인한 뒤 재시도하면 된다
      await handleUnauthorizedResponse(response);
      // 이미 지워진 기록(404)은 정리된 것으로 본다
      if (!response.ok && response.status !== 404) {
        throw new Error(`${kind}/${id} 삭제 실패 (${response.status})`);
      }
    }),
  );

  const failed = list.filter((_, i) => results[i].status === "rejected");
  writeCreated(failed);
  notify();
  return { deleted: list.length - failed.length, failed: failed.length };
}
