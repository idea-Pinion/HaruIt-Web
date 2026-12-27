// 부스 시연 모드: 주소 뒤에 ?demo=on 을 붙여 한 번 열면 이 브라우저에서 켜진다 (?demo=off 로 끔)
// 켜져 있는 동안 새로 만든 기록 id를 기억해 두었다가, "시연 종료"에서 그것만 지운다.
// 원래 있던 기록(시드)을 바꾸면 바꾸기 전 값을 기억해 두었다가 "시연 종료"에서 되돌린다
// (컨디션·메모 수정과 삭제, 목표 체크, 닉네임). 원래 있던 수면·학습·카페인 기록과 목표는 시연 중에 지울 수 없다.

import { handleUnauthorizedResponse } from "../api/authSession";

export type DemoRecordKind = "sleep" | "caffeine" | "study" | "condition" | "target";

type CreatedRecord = { kind: DemoRecordKind; id: number };

const FLAG_KEY = "haruit_demo_mode";
const CREATED_KEY = "haruit_demo_created";
const UNDO_KEY = "haruit_demo_undo";

// 원래 기록을 바꾸기 전 값. key당 처음 한 번만 남긴다(여러 번 바꿔도 맨 처음 값으로 되돌리기 위해)
type UndoEntry =
  | {
      type: "condition";
      key: string;
      recordId: number;
      recordDate: string;
      score: number;
      memo: string | null;
      deleted?: boolean;
    }
  | { type: "targetCheck"; key: string; targetId: number; date: string; checked: boolean }
  | { type: "profile"; key: string; nickname: string }
  | { type: "local"; key: string; storageKey: string; value: string | null };

export const DEMO_SEED_DELETE_MESSAGE =
  "시연 중에는 원래 있던 기록은 지울 수 없어요. 시연 중에 추가한 기록만 지울 수 있어요.";

function readCreated(): CreatedRecord[] {
  try {
    const raw = localStorage.getItem(CREATED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCreated(list: CreatedRecord[]) {
  try {
    localStorage.setItem(CREATED_KEY, JSON.stringify(list));
  } catch {
    // 스토리지 접근 불가 시 무시
  }
}

function readUndo(): UndoEntry[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(UNDO_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUndo(list: UndoEntry[]) {
  try {
    localStorage.setItem(UNDO_KEY, JSON.stringify(list));
  } catch {
    // 스토리지 접근 불가 시 무시
  }
}

function hasUndo(key: string) {
  return readUndo().some((entry) => entry.key === key);
}

function pushUndo(entry: UndoEntry) {
  if (hasUndo(entry.key)) return;
  writeUndo([...readUndo(), entry]);
}

function isCreatedInDemo(kind: DemoRecordKind, id: number) {
  return readCreated().some((item) => item.kind === kind && item.id === id);
}

export function isDemoMode(): boolean {
  try {
    return localStorage.getItem(FLAG_KEY) === "on";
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

    if (value === "on") localStorage.setItem(FLAG_KEY, "on");
    else {
      localStorage.removeItem(FLAG_KEY);
      localStorage.removeItem(CREATED_KEY);
      localStorage.removeItem(UNDO_KEY);
    }
    url.searchParams.delete("demo");
    window.history.replaceState(window.history.state, "", url.toString());
  } catch {
    // URL·스토리지 접근 불가 시 무시
  }
}

// 기록·목표 생성 API가 성공하면 호출한다. 시연 모드가 아니면 아무것도 하지 않는다
export function rememberCreated(kind: DemoRecordKind, id: unknown) {
  if (!isDemoMode() || typeof id !== "number") return;
  writeCreated([...readCreated(), { kind, id }]);
}

// 원래 있던 수면·학습·카페인 기록과 목표는 시연 중에 지우지 못한다 (지우면 되돌릴 값이 없음).
// 화면에서 삭제 확인 창을 띄우기 전에 불러, 지울 수 없으면 안내 문구를 받는다
export function demoDeleteBlockedMessage(kind: DemoRecordKind, id: number): string | null {
  return isDemoMode() && !isCreatedInDemo(kind, id) ? DEMO_SEED_DELETE_MESSAGE : null;
}

// API 직전 한 번 더 막는다 (화면에서 확인을 빠뜨려도 원래 기록이 지워지지 않게)
export function assertDemoDeletable(kind: DemoRecordKind, id: number) {
  const blocked = demoDeleteBlockedMessage(kind, id);
  if (blocked) throw new Error(blocked);
}

function mondayOf(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// 원래 있던 컨디션 기록을 수정·삭제하기 직전에 호출한다. 실패하면 예외를 던져 수정을 막는다
// (되돌릴 값을 못 남긴 채 바꾸면 다음 방문자에게 그대로 남기 때문)
export async function rememberConditionBefore(recordId: number, recordDate: string) {
  if (!isDemoMode() || isCreatedInDemo("condition", recordId)) return;
  const key = `condition:${recordId}`;
  if (hasUndo(key)) return;

  const response = await fetch(`/api/records/condition?weekStart=${mondayOf(recordDate)}`, {
    credentials: "include",
  });
  await handleUnauthorizedResponse(response);
  if (!response.ok) throw new Error("시연용 원래 기록을 확인하지 못했어요. 다시 시도해 주세요.");
  const list = await response.json();
  const original = Array.isArray(list) ? list.find((r) => r?.recordId === recordId) : null;
  // 되돌릴 값을 못 찾았으면 바꾸지 않는다 (찾지 못한 채 바꾸면 시연 종료 후에도 남는다)
  if (!original) throw new Error("시연용 원래 기록을 확인하지 못했어요. 새로고침 후 다시 시도해 주세요.");
  pushUndo({
    type: "condition",
    key,
    recordId,
    recordDate: original.recordDate,
    score: original.score,
    memo: original.memo ?? null,
  });
}

// 원래 있던 컨디션 기록을 지운 뒤 호출한다. 시연 종료 때 같은 값으로 다시 만든다
export function markConditionDeleted(recordId: number) {
  if (!isDemoMode()) return;
  writeUndo(
    readUndo().map((entry) =>
      entry.type === "condition" && entry.recordId === recordId ? { ...entry, deleted: true } : entry,
    ),
  );
}

// 원래 있던 목표를 체크·해제하기 직전에 호출한다 (바꾸기 전 상태 = 누르려는 상태의 반대)
export function rememberTargetCheckBefore(targetId: number, date: string, nextChecked: boolean) {
  if (!isDemoMode() || isCreatedInDemo("target", targetId)) return;
  pushUndo({ type: "targetCheck", key: `target:${targetId}:${date}`, targetId, date, checked: !nextChecked });
}

// 이 브라우저에만 저장하는 값(응원 메시지, 피곤도)을 바꾸기 직전에 호출한다
export function rememberLocalBefore(storageKey: string) {
  if (!isDemoMode()) return;
  let value: string | null;
  try {
    value = localStorage.getItem(storageKey);
  } catch {
    return;
  }
  pushUndo({ type: "local", key: `local:${storageKey}`, storageKey, value });
}

// 닉네임을 바꾸기 직전에 호출한다
export async function rememberProfileBefore() {
  if (!isDemoMode() || hasUndo("profile")) return;
  const response = await fetch("/api/users/me", { credentials: "include" });
  await handleUnauthorizedResponse(response);
  if (!response.ok) throw new Error("시연용 원래 정보를 확인하지 못했어요. 다시 시도해 주세요.");
  const me = await response.json();
  if (typeof me?.nickname === "string") pushUndo({ type: "profile", key: "profile", nickname: me.nickname });
}

async function sendJson(path: string, method: string, body?: unknown) {
  const response = await fetch(path, {
    method,
    credentials: "include",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  await handleUnauthorizedResponse(response);
  return response;
}

// 바꾸기 전 값으로 되돌린다. 목표 체크·해제는 서버에서 이미 그 상태여도 204라 몇 번을 보내도 같고,
// 404는 목표 자체가 없어진 경우라 되돌릴 것이 없으므로 되돌린 것으로 본다
async function restoreEntry(entry: UndoEntry) {
  if (entry.type === "local") {
    if (entry.value === null) localStorage.removeItem(entry.storageKey);
    else localStorage.setItem(entry.storageKey, entry.value);
    return;
  }
  let response: Response;
  if (entry.type === "condition") {
    const body = { recordDate: entry.recordDate, score: entry.score, memo: entry.memo };
    response = entry.deleted
      ? await sendJson("/api/records/condition", "POST", body)
      : await sendJson(`/api/records/condition/${entry.recordId}`, "PATCH", body);
  } else if (entry.type === "targetCheck") {
    response = await sendJson(
      `/api/targets/${entry.targetId}/checks/${encodeURIComponent(entry.date)}`,
      entry.checked ? "PUT" : "DELETE",
    );
    if (response.status === 404) return;
  } else {
    response = await sendJson("/api/users/me", "PATCH", { nickname: entry.nickname });
  }
  if (!response.ok) throw new Error(`${entry.key} 되돌리기 실패 (${response.status})`);
}

function deletePath({ kind, id }: CreatedRecord) {
  return kind === "target" ? `/api/targets/${id}` : `/api/records/${kind}/${id}`;
}

// 진행 중인 집중 타이머가 있으면 먼저 정지한다.
// 1분 이상이면 학습 기록이 생기므로 그 id를 돌려줘 함께 지운다 (다음 방문자에게 타이머가 이어지지 않게)
async function stopRunningTimer(): Promise<CreatedRecord | null> {
  try {
    const status = await fetch("/api/timer", { credentials: "include" });
    await handleUnauthorizedResponse(status);
    if (!status.ok) return null;
    const timer = await status.json();
    if (!timer?.running) return null;

    const stopped = await fetch("/api/timer/stop", { method: "POST", credentials: "include" });
    await handleUnauthorizedResponse(stopped);
    if (stopped.status !== 201) return null;
    const record = await stopped.json();
    return typeof record?.recordId === "number" ? { kind: "study", id: record.recordId } : null;
  } catch {
    return null;
  }
}

// 시연 중 만든 기록·목표만 삭제한다. 하나가 실패해도 나머지는 계속 지운다
export async function cleanupDemoRecords(): Promise<{ deleted: number; failed: number }> {
  const timerRecord = await stopRunningTimer();
  const list = timerRecord ? [...readCreated(), timerRecord] : readCreated();
  const results = await Promise.allSettled(
    list.map(async (item) => {
      const { kind, id } = item;
      const response = await fetch(deletePath(item), {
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

  // 새로 만든 기록을 지운 다음, 원래 기록을 바꾸기 전 값으로 되돌린다.
  // 시연 중에 만든 목표의 체크는 목표와 함께 지워졌으므로 건너뛴다
  const deletedTargets = new Set(
    list.filter((item, i) => item.kind === "target" && results[i].status === "fulfilled").map((item) => item.id),
  );
  const undo = readUndo().filter(
    (entry) => !(entry.type === "targetCheck" && deletedTargets.has(entry.targetId)),
  );
  const restoreResults = await Promise.allSettled(undo.map(restoreEntry));
  const restoreFailed = undo.filter((_, i) => restoreResults[i].status === "rejected");
  writeUndo(restoreFailed);

  return {
    deleted: list.length - failed.length,
    failed: failed.length + restoreFailed.length,
  };
}
