import React, { useState, useEffect, useCallback } from "react";
import Header from "./Header";
import TonightBanner from "./TonightBanner";
import { getHomeMessage, getDailySummary } from "./api/home";
import { getMyProfile } from "./api/user";
import {
  getConditionRecords,
  createConditionRecord,
  updateConditionRecord,
  deleteConditionRecord,
} from "./api/condition";
import { getTimer, startTimer, stopTimer } from "./api/timer";
import { rememberLocalBefore } from "./demo/demoMode";
import { PlusIcon, ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from "./icons";

// 메인 집중 타이머로 측정한 시간은 이 과목명으로 학습 기록에 저장된다
const TIMER_SUBJECT = "집중 타이머";
const CHEER_STORAGE_PREFIX = "haruit_cheer_messages_";

function formatLocalDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMondayOfWeek(dateObj) {
  const day = dateObj.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return new Date(
    dateObj.getFullYear(),
    dateObj.getMonth(),
    dateObj.getDate() + diffToMonday,
  );
}

function scoreToMood(score) {
  if (typeof score !== "number") return null;
  const normalized = score <= 5 ? score * 20 : score;
  if (normalized < 35) return "bad";
  if (normalized < 75) return "normal";
  return "good";
}

function moodToApiScore(mood) {
  if (mood === "bad") return 1;
  if (mood === "normal") return 3;
  if (mood === "good") return 5;
  return 3;
}


// 같은 브라우저를 쓰는 다른 계정과 섞이지 않도록 응원은 계정 id별로 저장한다
async function fetchCheerUserId() {
  const me = await getMyProfile();
  if (me?.id == null) throw new Error("계정 정보를 확인하지 못했어요.");
  return me.id;
}

// 저장된 응원 목록(최신순)을 읽는다. 데이터가 없거나 깨져 있으면 빈 배열을 돌려준다
function loadCheerMessages(userId) {
  try {
    const parsed = JSON.parse(
      localStorage.getItem(CHEER_STORAGE_PREFIX + userId) || "[]",
    );
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item?.id != null &&
        typeof item.message === "string" &&
        typeof item.date === "string",
    );
  } catch {
    return [];
  }
}

function saveCheerMessages(userId, list) {
  rememberLocalBefore(CHEER_STORAGE_PREFIX + userId);
  localStorage.setItem(CHEER_STORAGE_PREFIX + userId, JSON.stringify(list));
}

// 집중 타이머 아래 안내용: 3660초 → "1시간 1분", 1800초 → "30분"
function formatStudyTotal(seconds) {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}분`;
  return minutes === 0 ? `${hours}시간` : `${hours}시간 ${minutes}분`;
}

export default function MainPage({ onNavigate }) {
  const now = new Date();
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth() + 1;
  const todayDate = now.getDate();
  const todayStr = formatLocalDate(now);

  const [currentMonth, setCurrentMonth] = useState(todayMonth);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDay, setActiveDay] = useState(todayDate);

  // 집중 타이머는 서버 타이머(/timer)와 연동한다.
  // 시계 = 오늘 저장된 학습 시간(baseSeconds) + 진행 중인 측정 시간. 정지하면 학습 기록으로 저장된다
  const [baseSeconds, setBaseSeconds] = useState(0);
  const [timerStartedAt, setTimerStartedAt] = useState(null); // 측정 시작 시각(ms), 멈춰 있으면 null
  const [timerTick, setTimerTick] = useState(() => Date.now());
  const [isTimerBusy, setIsTimerBusy] = useState(false);
  const [timerNotice, setTimerNotice] = useState("");
  const isRunning = timerStartedAt != null;
  const runningSeconds = isRunning
    ? Math.max(0, Math.floor((timerTick - timerStartedAt) / 1000))
    : 0;
  const totalSeconds = baseSeconds + runningSeconds;

  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [cheerModalOpen, setCheerModalOpen] = useState(false);
  const [memoInput, setMemoInput] = useState("");
  const [cheerInput, setCheerInput] = useState("");
  const [aiCheerText, setAiCheerText] = useState(
    "오늘도 기록을 남기는 것만으로 충분히 잘하고 있어요. 충분한 잠도 잊지 마세요.",
  );
  const [isAiGenerated, setIsAiGenerated] = useState(true);
  const [cheerMessages, setCheerMessages] = useState([]);
  const [cheerUserId, setCheerUserId] = useState(null);
  const [cheerError, setCheerError] = useState("");
  const [isSavingCheer, setIsSavingCheer] = useState(false);

  // 내가 쓴 응원이 있으면 가장 최근 것을, 없으면 서버 문구를 보여준다
  const latestCheer = cheerMessages[0];
  const cheerText = latestCheer ? latestCheer.message : aiCheerText;
  const showAiCheer = !latestCheer && isAiGenerated;

  const [moodData, setMoodData] = useState({});
  const [recordIdMap, setRecordIdMap] = useState({});
  const [isSavingMood, setIsSavingMood] = useState(false);

  // 측정 중에는 1초마다 시계를 갱신한다
  useEffect(() => {
    if (!isRunning) return;
    setTimerTick(Date.now());
    const timer = setInterval(() => setTimerTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  // 서버 타이머 상태로 맞춘다 (새로고침·다른 탭·다른 기기에서 시작한 측정도 이어서 보여 준다).
  // 브라우저 시계가 어긋나도 맞도록 서버가 계산한 경과 시간으로 시작 시각을 되짚는다
  const syncTimer = useCallback(async () => {
    try {
      const res = await getTimer();
      setTimerStartedAt(
        res?.running ? Date.now() - (Number(res.elapsedSeconds) || 0) * 1000 : null,
      );
    } catch (err) {
      console.error("타이머 상태 조회 에러:", err);
    }
  }, []);

  useEffect(() => {
    syncTimer();
  }, [syncTimer]);

  useEffect(() => {
    let cancelled = false;

    const loadHomeData = async () => {
      try {
        const msgRes = await getHomeMessage();
        if (!cancelled && msgRes?.message) {
          setAiCheerText(msgRes.message);
          if (typeof msgRes.aiGenerated === "boolean") {
            setIsAiGenerated(msgRes.aiGenerated);
          }
        }
      } catch (err) {
        console.error("홈 메시지 조회 에러:", err);
      }

      try {
        const dailyRes = await getDailySummary(todayStr);
        if (!cancelled && dailyRes?.summary) {
          const studyMinutes = Number(dailyRes.summary.studyMinutes);
          if (Number.isFinite(studyMinutes) && studyMinutes > 0) {
            setBaseSeconds(Math.round(studyMinutes * 60));
          }
        }
      } catch (err) {
        console.error("일별 요약 조회 에러:", err);
      }
    };

    loadHomeData();
    return () => {
      cancelled = true;
    };
  }, [todayStr]);

  useEffect(() => {
    let cancelled = false;

    fetchCheerUserId()
      .then((userId) => {
        if (cancelled) return;
        setCheerUserId(userId);
        setCheerMessages(loadCheerMessages(userId));
      })
      .catch((err) => console.error("응원 메시지 조회 에러:", err));

    return () => {
      cancelled = true;
    };
  }, []);

  const loadMonthConditions = useCallback(async (year, month) => {
    const firstOfMonth = new Date(year, month - 1, 1);
    const lastOfMonth = new Date(year, month, 0);
    const weekStarts = [];

    const cursor = getMondayOfWeek(firstOfMonth);
    while (cursor <= lastOfMonth) {
      weekStarts.push(formatLocalDate(cursor));
      cursor.setDate(cursor.getDate() + 7);
    }

    try {
      const results = await Promise.all(
        weekStarts.map((ws) => getConditionRecords(ws).catch(() => [])),
      );

      const nextMood = {};
      const nextIds = {};

      results.forEach((list) => {
        if (!Array.isArray(list)) return;
        list.forEach((item) => {
          if (!item?.recordDate) return;
          const [y, m, d] = item.recordDate.split("-").map(Number);
          if (y === year && m === month) {
            const key = `${m}-${d}`;
            const mood = scoreToMood(item.score);
            if (mood || item.memo) {
              nextMood[key] = {
                mood: mood || "normal",
                memo: item.memo || "",
              };
            }
            if (item.recordId != null) {
              nextIds[key] = item.recordId;
            }
          }
        });
      });

      setMoodData(nextMood);
      setRecordIdMap(nextIds);
    } catch (err) {
      console.error("월간 컨디션 조회 에러:", err);
    }
  }, []);

  useEffect(() => {
    loadMonthConditions(todayYear, currentMonth);
  }, [todayYear, currentMonth, loadMonthConditions]);

  const h = Math.floor(totalSeconds / 3600) % 24;
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;

  const hourDeg = (h % 12) * 30 + m * 0.5;
  const minuteDeg = m * 6 + s * 0.1;
  const secondDeg = s * 6;

  const firstDay = new Date(todayYear, currentMonth - 1, 1).getDay();
  const lastDate = new Date(todayYear, currentMonth, 0).getDate();
  const totalCells = firstDay + lastDate > 35 ? 42 : 35;
  const rowCount = totalCells / 7;
  const cells = Array.from({ length: totalCells }, (_, i) => i - firstDay + 1);

  const openDayEditor = (day) => {
    setActiveDay(day);
    const existing = moodData[`${currentMonth}-${day}`];
    setMemoInput(existing?.memo || "");
    setRecordModalOpen(true);
  };

  const handleSaveMood = async (moodType) => {
    const key = `${currentMonth}-${activeDay}`;
    const recordDate = `${todayYear}-${String(currentMonth).padStart(
      2,
      "0",
    )}-${String(activeDay).padStart(2, "0")}`;
    const existingId = recordIdMap[key];
    const trimmedMemo = memoInput.trim();

    setIsSavingMood(true);
    try {
      if (!moodType && !trimmedMemo) {
        if (existingId != null) {
          await deleteConditionRecord(existingId, recordDate);
        }
        setMoodData((prev) => {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        });
        setRecordIdMap((prev) => {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        });
      } else {
        const payload = {
          recordDate,
          score: moodToApiScore(moodType || "normal"),
          memo: trimmedMemo,
        };

        if (existingId != null) {
          const updated = await updateConditionRecord(existingId, payload);
          if (updated?.recordId != null) {
            setRecordIdMap((prev) => ({ ...prev, [key]: updated.recordId }));
          }
        } else {
          const created = await createConditionRecord(payload);
          if (created?.recordId != null) {
            setRecordIdMap((prev) => ({ ...prev, [key]: created.recordId }));
          }
        }

        setMoodData((prev) => ({
          ...prev,
          [key]: { mood: moodType || "normal", memo: trimmedMemo },
        }));
      }
    } catch (err) {
      console.error("컨디션 저장/삭제 에러:", err);
    } finally {
      setIsSavingMood(false);
      setRecordModalOpen(false);
    }
  };

  const handleToggleTimer = async () => {
    if (isTimerBusy) return;
    setIsTimerBusy(true);
    setTimerNotice("");
    try {
      if (!isRunning) {
        const res = await startTimer(TIMER_SUBJECT);
        setTimerStartedAt(Date.now() - (Number(res?.elapsedSeconds) || 0) * 1000);
      } else {
        const created = await stopTimer();
        setTimerStartedAt(null);
        if (created) {
          setBaseSeconds((prev) => prev + created.minutes * 60);
          setTimerNotice(`${created.minutes}분을 학습 기록에 저장했어요`);
        } else {
          setTimerNotice("1분 미만은 기록되지 않아요");
        }
      }
    } catch (err) {
      // 다른 탭·기기에서 이미 시작(TM001)하거나 정지(TM002)한 경우 서버 상태로 맞춘다
      if (err?.code === "TM001" || err?.code === "TM002") {
        await syncTimer();
        setTimerNotice("다른 화면의 타이머 상태로 맞췄어요");
      } else {
        setTimerNotice(err?.message || "타이머 요청에 실패했어요");
      }
    } finally {
      setIsTimerBusy(false);
    }
  };

  const closeCheerModal = () => {
    setCheerError("");
    setCheerModalOpen(false);
  };

  const handleSaveCheer = async (e) => {
    e.preventDefault();
    if (isSavingCheer) return;

    const message = cheerInput.trim();
    if (message) {
      setIsSavingCheer(true);
      setCheerError("");
      try {
        const userId = cheerUserId ?? (await fetchCheerUserId());
        const createdAt = new Date();
        const nextMessages = [
          {
            id: createdAt.getTime(),
            message,
            date: formatLocalDate(createdAt).replaceAll("-", "."),
          },
          ...loadCheerMessages(userId),
        ];
        saveCheerMessages(userId, nextMessages);
        setCheerUserId(userId);
        setCheerMessages(nextMessages);
      } catch (err) {
        // 입력한 내용을 잃지 않도록 모달을 열어 둔다
        console.error("응원 메시지 저장 에러:", err);
        setCheerError("응원을 저장하지 못했어요. 다시 시도해 주세요.");
        return;
      } finally {
        setIsSavingCheer(false);
      }
    }
    setCheerInput("");
    closeCheerModal();
  };

  const monthEntries = Object.entries(moodData).filter(([k]) =>
    k.startsWith(`${currentMonth}-`),
  );
  const goodCount = monthEntries.filter(([, v]) => v.mood === "good").length;
  const normalCount = monthEntries.filter(
    ([, v]) => v.mood === "normal",
  ).length;
  const badCount = monthEntries.filter(([, v]) => v.mood === "bad").length;
  const totalLogged = goodCount + normalCount + badCount;

  const moodMeta = {
    good: { label: "좋음", color: "#4ecb96", bg: "#ecfdf5", text: "#047857" },
    normal: { label: "보통", color: "#eab308", bg: "#fefce8", text: "#a16207" },
    bad: { label: "나쁨", color: "#f43f5e", bg: "#fff1f2", text: "#be123c" },
  };

  const activeKey = `${currentMonth}-${activeDay}`;
  const activeEntry = moodData[activeKey];

  return (
    <div className="app-root">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');

        html,
        body,
        #root {
          margin: 0;
          padding: 0;
          width: 100%;
          max-width: none;
          overflow-x: hidden;
        }

        .app-root,
        .app-root *,
        .app-root *::before,
        .app-root *::after {
          box-sizing: border-box;
          font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
        }

        .app-root {
          width: 100%;
          max-width: none;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background-color: #f8faf9;
          color: #0f172a;
          -webkit-font-smoothing: antialiased;
          border-left: none;
        }

        /* 다른 페이지(.page-container: 최대 1480px, 좌우 32px)와 폭·시작 위치를 맞춘다 */
        .page-container {
          width: 100%;
          max-width: 1480px;
          margin: 0 auto;
          padding: 28px 32px 44px;
          border-left: none;
        }

        .welcome-strip {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 22px;
        }

        .title-area {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          text-align: left;
        }

        .page-title {
          font-size: 24px;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.5px;
          line-height: 1.3;
          margin: 0;
        }

        .page-subtitle {
          font-size: 14px;
          color: #64748b;
          margin-top: 6px;
          line-height: 1.4;
        }

        .kpi-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
        }

        .kpi-chip {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          padding: 8px 14px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 13px;
          color: #475569;
        }

        .kpi-chip strong {
          color: #0f172a;
          font-weight: 800;
        }

        .kpi-mood-item {
          display: inline-flex;
          align-items: center;
          gap: 4.5px;
        }

        .content-grid {
          width: 100%;
          max-width: none;
          display: grid;
          grid-template-columns: minmax(0, 1fr) 356px;
          gap: 24px;
          align-items: stretch;
        }

        .calendar-box {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03), 0 8px 20px rgba(15, 23, 42, 0.03);
          overflow: hidden;
          min-width: 0;
          display: flex;
          flex-direction: column;
        }

        .cal-toolbar {
          padding: 12px 18px;
          border-bottom: 1px solid #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }

        .cal-controls {
          display: flex;
          align-items: center;
          gap: 6px;
          position: relative;
        }

        .icon-nav-btn {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          color: #475569;
          font-size: 15px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .month-trigger {
          height: 30px;
          padding: 0 12px;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          font-size: 13px;
          font-weight: 700;
          color: #0f172a;
          display: flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
        }

        .month-popover {
          position: absolute;
          top: 36px;
          left: 0;
          width: 216px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 7px;
          box-shadow: 0 12px 28px rgba(15, 23, 42, 0.12);
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 4px;
          z-index: 30;
        }

        .month-cell-btn {
          border: none;
          background: transparent;
          padding: 6px 4px;
          border-radius: 7px;
          font-size: 12.5px;
          font-weight: 600;
          color: #334155;
          cursor: pointer;
        }
        .month-cell-btn:hover,
        .month-cell-btn.active {
          background: #ecfdf5;
          color: #059669;
        }

        .legend-dots-only {
          display: flex;
          align-items: center;
          gap: 7px;
          background: #f8fafc;
          padding: 4px 11px;
          border-radius: 99px;
          border: 1px solid #f1f5f9;
        }

        .color-only-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          display: inline-block;
        }

        .week-header {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          background: #fafcfb;
          border-bottom: 1px solid #e2e8f0;
        }

        .week-th {
          padding: 9px 0;
          text-align: center;
          font-size: 12.5px;
          font-weight: 700;
          color: #64748b;
          border-right: 1px solid #f1f5f9;
        }
        .week-th:last-child { border-right: none; }
        .week-th.sun { color: #e11d48; }
        .week-th.sat { color: #2563eb; }

        .days-table {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          grid-template-rows: repeat(var(--rows, 5), 96px);
          flex: 1;
        }

        .day-box {
          min-width: 0;
          padding: 9px 9px;
          border-right: 1px solid #f1f5f9;
          border-bottom: 1px solid #f1f5f9;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
          background: #ffffff;
        }

        .day-box:nth-child(7n) { border-right: none; }
        .day-box.blank { background: #fcfdfd; }
        .day-box.sun-col { background: #fffafb; }
        .day-box.sat-col { background: #fafcff; }
        .day-box.clickable { cursor: pointer; }
        .day-box.clickable:hover { background: #f4fbf8; }

        .day-box.selected-box {
          background: #f0fdf7 !important;
          box-shadow: inset 0 0 0 1.5px #4ecb96;
        }

        .day-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .day-digit {
          font-size: 13px;
          font-weight: 700;
          color: #334155;
        }
        .day-box.sun-col .day-digit { color: #e11d48; }
        .day-box.sat-col .day-digit { color: #2563eb; }

        .day-box.selected-box .day-digit {
          background: #4ecb96;
          color: #ffffff;
          width: 21px;
          height: 21px;
          border-radius: 6px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 11.5px;
          font-weight: 800;
        }

        .mood-dot-filled {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        .empty-ring {
          width: 9.5px;
          height: 9.5px;
          border-radius: 50%;
          border: 1.5px dashed #cbd5e1;
        }

        .day-head-right {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .day-note {
          font-size: 12px;
          color: #475569;
          line-height: 1.3;
          text-align: center;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          word-break: keep-all;
          overflow-wrap: anywhere;
        }

        /* 칸 높이에 맞춰 메모 줄 수를 늘린다 (칸이 크면 긴 메모도 끝까지 보이게).
           메모는 길이와 상관없이 날짜 바로 아래에서 시작한다 */
        .day-box { container-type: size; justify-content: flex-start; gap: 4px; }
        /* 기준은 칸 안쪽 높이(위아래 여백 제외) = 날짜 줄 21px + 간격 4px + 메모 줄 수 × 15.6px */
        @container (min-height: 72px) { .day-note { -webkit-line-clamp: 3; } }
        @container (min-height: 88px) { .day-note { -webkit-line-clamp: 4; } }
        @container (min-height: 104px) { .day-note { -webkit-line-clamp: 5; } }
        @container (min-height: 120px) { .day-note { -webkit-line-clamp: 6; } }

        /* + 표시는 날짜 줄(기분 점 왼쪽)에 둔다. 아래 구석에 두면 메모 글자를 가렸다 */
        .quick-add-btn {
          width: 18px;
          height: 18px;
          border-radius: 5px;
          background: #4ecb96;
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .side-col {
          display: flex;
          flex-direction: column;
          gap: 16px;
          min-width: 0;
        }

        .widget-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          padding: 16px 18px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03), 0 8px 20px rgba(15, 23, 42, 0.03);
          display: flex;
          flex-direction: column;
        }

        .widget-card.cheer-card {
          flex: 1;
          justify-content: space-between;
        }

        .widget-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }

        .widget-title {
          font-size: 15px;
          font-weight: 800;
          color: #0f172a;
          margin: 0;
        }

        .live-badge {
          font-size: 11px;
          font-weight: 700;
          color: #059669;
          background: #ecfdf5;
          padding: 3px 9px;
          border-radius: 99px;
          display: inline-flex;
          align-items: center;
          gap: 4.5px;
        }

        .live-badge::before {
          content: "";
          width: 5.5px;
          height: 5.5px;
          border-radius: 50%;
          background: currentColor;
        }

        .ai-badge {
          display: inline-flex;
          align-items: center;
          font-size: 10.5px;
          font-weight: 800;
          color: #059669;
          background: #ecfdf5;
          padding: 2.5px 7px;
          border-radius: 6px;
        }

        .clock-stage {
          background: linear-gradient(180deg, #f0fdf7 0%, #e6f9f0 100%);
          border: 1px solid #d1fae5;
          border-radius: 14px;
          padding: 18px 14px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }

        .analog-face {
          width: 176px;
          height: 176px;
          border-radius: 50%;
          background: #ffffff;
          border: 1.5px solid #d1fae5;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 14px rgba(5, 150, 105, 0.07);
        }

        .hour-tick {
          position: absolute;
          width: 2px;
          height: 7px;
          background: #cbd5e1;
          top: 7px;
          left: 50%;
          margin-left: -1px;
          transform-origin: 50% 81px;
        }

        .needle {
          position: absolute;
          bottom: 50%;
          left: 50%;
          transform-origin: bottom center;
          border-radius: 4px;
        }

        .center-hub {
          width: 9.5px;
          height: 9.5px;
          border-radius: 50%;
          background: #064e3b;
          border: 2px solid #ffffff;
          z-index: 5;
        }

        .digital-readout {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 14px;
        }

        .digit-segment {
          width: 64px;
          height: 46px;
          background: #ffffff;
          border: 1px solid #d1fae5;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 23px;
          font-weight: 800;
          color: #064e3b;
          font-variant-numeric: tabular-nums;
        }

        .colon-mark {
          font-size: 18px;
          font-weight: 800;
          color: #4ecb96;
        }

        .timer-controls {
          display: grid;
          grid-template-columns: 1fr;
          gap: 8px;
          margin-top: 12px;
          width: 100%;
        }

        .timer-btn {
          height: 36px;
          border-radius: 9px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          font-size: 13px;
          font-weight: 700;
          color: #334155;
          cursor: pointer;
        }
        .timer-btn.is-idle { background: #4ecb96; border-color: #4ecb96; color: #ffffff; }
        .timer-btn.is-idle:hover:not(:disabled) { background: #3ab984; }
        .timer-btn.is-running { background: #ffffff; border-color: #fca5a5; color: #dc2626; }
        .timer-btn.is-running:hover:not(:disabled) { background: #fef2f2; }
        .timer-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .timer-notice {
          min-height: 16px;
          margin: 6px 0 0;
          font-size: 11.5px;
          font-weight: 600;
          color: #047857;
          text-align: center;
        }

        .ai-message-bubble {
          background: #f8fafc;
          border: 1px solid #f1f5f9;
          border-radius: 12px;
          padding: 16px 14px;
          min-height: 92px;
          flex: 1;
          font-size: 13px;
          color: #334155;
          line-height: 1.55;
          text-align: center;
          display: flex;
          align-items: center;
          justify-content: center;
          word-break: keep-all;
          margin-bottom: 12px;
        }

        .primary-action-btn {
          width: 100%;
          height: 40px;
          padding: 0 14px;
          border-radius: 10px;
          border: none;
          background: #4ecb96;
          color: #ffffff;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
        }

        .modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.45);
          backdrop-filter: blur(3px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          padding: 20px;
        }

        .modal-box {
          background: #ffffff;
          border-radius: 20px;
          padding: 24px;
          width: 100%;
          max-width: 400px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.16);
          text-align: left;
        }

        .modal-title {
          font-size: 17px;
          font-weight: 800;
          color: #0f172a;
          margin: 0;
        }

        .modal-desc {
          font-size: 13px;
          color: #64748b;
          margin: 4px 0 0;
        }

        .mood-selector-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
          margin: 16px 0;
        }

        .mood-card-btn {
          border: 1.5px solid #e2e8f0;
          background: #ffffff;
          border-radius: 12px;
          padding: 12px 8px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 700;
          color: #334155;
          cursor: pointer;
        }

        .memo-field {
          width: 100%;
          height: 84px;
          border: 1px solid #cbd5e1;
          border-radius: 12px;
          padding: 12px;
          font-size: 13.5px;
          resize: none;
          margin-top: 12px;
        }

        .memo-field.cheer-field {
          border-color: #52C693;
        }

        .memo-field.cheer-field:focus {
          outline: none;
          box-shadow: 0 0 0 3px rgba(82, 198, 147, 0.15);
        }

        .modal-footer-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 12px;
        }

        .delete-record-btn {
          border: none;
          background: transparent;
          color: #94a3b8;
          font-size: 13px;
          font-weight: 600;
          padding: 6px 8px;
          border-radius: 8px;
          cursor: pointer;
        }

        .close-teal-btn {
          border: 1.5px solid #0e7490;
          background: #ecfeff;
          color: #0e7490;
          padding: 7px 16px;
          border-radius: 9px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }

        html[data-theme="dark"] .app-root {
          background-color: #0b1120;
          color: #f1f5f9;
        }
        html[data-theme="dark"] .calendar-box,
        html[data-theme="dark"] .widget-card,
        html[data-theme="dark"] .kpi-chip,
        html[data-theme="dark"] .month-trigger,
        html[data-theme="dark"] .icon-nav-btn,
        html[data-theme="dark"] .month-popover,
        html[data-theme="dark"] .modal-box {
          background: #131c31;
          border-color: #1e293b;
          color: #f1f5f9;
        }
        html[data-theme="dark"] .week-header,
        html[data-theme="dark"] .legend-dots-only,
        html[data-theme="dark"] .ai-message-bubble {
          background: #0f172a;
          border-color: #1e293b;
          color: #cbd5e1;
        }
        html[data-theme="dark"] .day-box,
        html[data-theme="dark"] .day-box.sun-col,
        html[data-theme="dark"] .day-box.sat-col {
          background: #131c31;
          border-color: #1e293b;
        }
        html[data-theme="dark"] .day-box.blank {
          background: #0b1120;
        }
        html[data-theme="dark"] .week-th { border-right-color: #1e293b; color: #94a3b8; }
        html[data-theme="dark"] .week-th.sun { color: #fb7185; }
        html[data-theme="dark"] .week-th.sat { color: #60a5fa; }
        html[data-theme="dark"] .day-digit { color: #e2e8f0; }
        html[data-theme="dark"] .day-box.sun-col .day-digit { color: #fb7185; }
        html[data-theme="dark"] .day-box.sat-col .day-digit { color: #60a5fa; }
        html[data-theme="dark"] .day-box.clickable:hover { background: #172340; }
        html[data-theme="dark"] .day-box.selected-box { background: #0f2a24 !important; }
        html[data-theme="dark"] .day-box.selected-box .day-digit { color: #052e1f; }
        html[data-theme="dark"] .empty-ring { border-color: #475569; }
        html[data-theme="dark"] .cal-toolbar { border-bottom-color: #1e293b; }
        html[data-theme="dark"] .live-badge,
        html[data-theme="dark"] .ai-badge { background: rgba(78, 203, 150, 0.14); color: #6ee7b7; }
        html[data-theme="dark"] .page-title,
        html[data-theme="dark"] .widget-title,
        html[data-theme="dark"] .modal-title,
        html[data-theme="dark"] .kpi-chip strong {
          color: #f8fafc;
        }
        html[data-theme="dark"] .page-subtitle,
        html[data-theme="dark"] .modal-desc,
        html[data-theme="dark"] .day-note {
          color: #94a3b8;
        }
        html[data-theme="dark"] .mood-card-btn,
        html[data-theme="dark"] .timer-btn {
          background: #0f172a;
          border-color: #334155;
          color: #e2e8f0;
        }
        html[data-theme="dark"] .timer-btn.is-idle { background: #4ecb96; border-color: #4ecb96; color: #052e1f; }
        html[data-theme="dark"] .timer-btn.is-running { background: #0f172a; border-color: #7f1d1d; color: #fca5a5; }
        html[data-theme="dark"] .timer-notice { color: #a7f3d0; }
        html[data-theme="dark"] .clock-stage {
          background: linear-gradient(180deg, #064e3b 0%, #0f172a 100%);
          border-color: #1e293b;
        }


        @media (max-width: 1180px) {
          .content-grid {
            grid-template-columns: 1fr;
            align-items: start;
          }
          .days-table {
            grid-template-rows: repeat(var(--rows, 5), 100px);
          }
        }

        /* 좌우 여백은 헤더(.gnb-bar)와 같은 지점(1024px)에서 16px로 줄인다 */
        @media (max-width: 1024px) {
          .page-container {
            padding: 20px 16px 32px;
          }
        }

        /* 휴대폰: 달력 칸을 거의 정사각형으로 줄여 한 달이 한눈에 들어오게 한다.
           칸에는 날짜와 기분 점만 두고, 메모·빈 점·+ 표시는 숨긴다 (칸을 누르면 편집 창이 열림) */
        @media (max-width: 640px) {
          .cal-toolbar { padding: 10px 12px; }
          .week-th { padding: 7px 0; font-size: 11.5px; }
          .days-table {
            grid-template-rows: repeat(var(--rows, 5), 50px);
          }
          .day-box {
            padding: 6px 2px;
            justify-content: flex-start;
            align-items: center;
          }
          .day-head {
            flex-direction: column;
            justify-content: flex-start;
            gap: 5px;
          }
          .day-digit { font-size: 13px; }
          .day-box.selected-box .day-digit { width: 22px; height: 22px; font-size: 12px; }
          .mood-dot-filled { width: 7px; height: 7px; }
          .empty-ring,
          .day-note,
          .quick-add-btn { display: none; }
        }

        /* 데스크톱: 배너·달력·집중 타이머·AI 응원함이 스크롤 없이 한 화면에 들어오게 한다.
           페이지를 화면 높이에 고정하고, 남는 높이를 달력 줄(1fr)과 응원함이 나눠 갖는다. */
        @media (min-width: 1181px) {
          .app-root { height: 100vh; height: 100dvh; min-height: 0; }
          .page-container {
            flex: 1;
            min-height: 0;
            display: flex;
            flex-direction: column;
            padding-top: 18px;
            padding-bottom: 18px;
            overflow-y: auto; /* 아주 작은 화면에서만 스크롤 */
          }
          .welcome-strip { margin-bottom: 14px; }
          .content-grid { flex: 1; min-height: 0; align-items: stretch; }
          .calendar-box { min-height: 0; }
          .days-table {
            grid-template-rows: repeat(var(--rows, 5), minmax(52px, 1fr));
            min-height: 0;
          }
          .side-col { min-height: 0; gap: 14px; }
          .widget-header { margin-bottom: 10px; }
          /* 남는 높이는 집중 타이머가 가져가고, 응원함은 내용 높이만 쓴다 */
          .side-col > .widget-card:first-child { flex: 1; min-height: 0; }
          .widget-card.cheer-card { flex: none; }
          .ai-message-bubble { min-height: 56px; flex: none; }
          /* 시계 크기를 타이머 영역 높이에 맞춘다 (cqh: 이 영역 높이의 1%) */
          .clock-stage {
            flex: 1;
            min-height: 0;
            padding: 12px 14px;
            container-type: size;
            justify-content: center;
          }
          .analog-face {
            --face: clamp(112px, min(calc(100cqh - 150px), calc(100cqw - 24px)), 280px);
            width: var(--face);
            height: var(--face);
            flex-shrink: 0;
          }
          .hour-tick { transform-origin: 50% calc(var(--face) / 2 - 7px); }
        }

        /* 높이가 낮은 화면(노트북 등): 숫자 칸·여백을 줄이고 부제를 숨긴다 */
        @media (min-width: 1181px) and (max-height: 900px) {
          .digital-readout { margin-top: 10px; }
          .digit-segment { height: 40px; font-size: 21px; }
          .timer-controls { margin-top: 10px; }
        }
        @media (min-width: 1181px) and (max-height: 780px) {
          .page-title { font-size: 20px; }
          .page-subtitle { display: none; }
        }
      `}</style>

      <Header activeNav="record" onNavigate={onNavigate} />

      <div className="page-container">
        <div className="welcome-strip">
          <div className="title-area">
            <h1 className="page-title">오늘의 하루를 기록해 보세요</h1>
            <p className="page-subtitle">
              날짜를 클릭하면 기분 상태와 한 줄 회고를 남길 수 있습니다.
            </p>
          </div>

          <div className="kpi-row">
            <TonightBanner onNavigate={onNavigate} />
            <div className="kpi-chip">
              <span>이번 달 기록</span>
              <strong>{totalLogged}일</strong>
            </div>
            <div className="kpi-chip">
              <span className="kpi-mood-item">
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: "#4ecb96",
                  }}
                />
                <span>좋음</span>
                <strong>{goodCount}일</strong>
              </span>
              <span style={{ color: "#e2e8f0" }}>|</span>
              <span className="kpi-mood-item">
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: "#eab308",
                  }}
                />
                <span>보통</span>
                <strong>{normalCount}일</strong>
              </span>
              <span style={{ color: "#e2e8f0" }}>|</span>
              <span className="kpi-mood-item">
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: "#f43f5e",
                  }}
                />
                <span>나쁨</span>
                <strong>{badCount}일</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="content-grid">
          <section className="calendar-box">
            <div className="cal-toolbar">
              <div className="cal-controls">
                <button
                  type="button"
                  className="icon-nav-btn"
                  onClick={() =>
                    setCurrentMonth((prev) => (prev === 1 ? 12 : prev - 1))
                  }
                  title="이전 달"
                  aria-label="이전 달"
                >
                  <ChevronLeftIcon size={16} />
                </button>
                <button
                  type="button"
                  className="month-trigger"
                  onClick={() => setMenuOpen((prev) => !prev)}
                >
                  <span>
                    {todayYear}년 {currentMonth}월
                  </span>
                  <span style={{ display: "inline-flex", color: "#64748b" }}>
                    <ChevronDownIcon size={14} />
                  </span>
                </button>
                <button
                  type="button"
                  className="icon-nav-btn"
                  onClick={() =>
                    setCurrentMonth((prev) => (prev === 12 ? 1 : prev + 1))
                  }
                  title="다음 달"
                  aria-label="다음 달"
                >
                  <ChevronRightIcon size={16} />
                </button>

                {menuOpen && (
                  <div className="month-popover">
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(
                      (monthNum) => (
                        <button
                          key={monthNum}
                          type="button"
                          className={`month-cell-btn ${
                            monthNum === currentMonth ? "active" : ""
                          }`}
                          onClick={() => {
                            setCurrentMonth(monthNum);
                            setMenuOpen(false);
                          }}
                        >
                          {monthNum}월
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>

              <div className="legend-dots-only" aria-label="기분 색상 안내">
                <span
                  className="color-only-dot"
                  style={{ background: "#4ecb96" }}
                  title="좋음"
                />
                <span
                  className="color-only-dot"
                  style={{ background: "#eab308" }}
                  title="보통"
                />
                <span
                  className="color-only-dot"
                  style={{ background: "#f43f5e" }}
                  title="나쁨"
                />
              </div>
            </div>

            <div className="week-header">
              {["일", "월", "화", "수", "목", "금", "토"].map((w, idx) => (
                <div
                  key={w}
                  className={`week-th ${
                    idx === 0 ? "sun" : idx === 6 ? "sat" : ""
                  }`}
                >
                  {w}
                </div>
              ))}
            </div>

            <div className="days-table" style={{ "--rows": rowCount }}>
              {cells.map((day, idx) => {
                const col = idx % 7;
                const isValid = day >= 1 && day <= lastDate;
                const key = `${currentMonth}-${day}`;
                const entry = moodData[key];
                const isSelected = isValid && day === activeDay;
                const moodColor = entry?.mood
                  ? moodMeta[entry.mood]?.color
                  : null;

                return (
                  <div
                    key={idx}
                    className={`day-box ${!isValid ? "blank" : ""} ${
                      col === 0 ? "sun-col" : col === 6 ? "sat-col" : ""
                    } ${isValid ? "clickable" : ""} ${
                      isSelected ? "selected-box" : ""
                    }`}
                    onClick={() => {
                      if (isValid) openDayEditor(day);
                    }}
                  >
                    {isValid ? (
                      <>
                        <div className="day-head">
                          <span className="day-digit">{day}</span>
                          <span className="day-head-right">
                            {isSelected && (
                              <span className="quick-add-btn">
                                <PlusIcon size={12} strokeWidth={3} />
                              </span>
                            )}
                            {moodColor ? (
                              <span
                                className="mood-dot-filled"
                                style={{ background: moodColor }}
                              />
                            ) : (
                              <span className="empty-ring" />
                            )}
                          </span>
                        </div>

                        {entry?.memo ? (
                          <div className="day-note" title={entry.memo}>
                            {entry.memo}
                          </div>
                        ) : (
                          <div />
                        )}
                      </>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="side-col">
            <section className="widget-card">
              <div className="widget-header">
                <h2 className="widget-title">오늘의 집중 시간</h2>
                <span className="live-badge">
                  {isRunning ? "측정 중" : totalSeconds > 0 ? "오늘 누적" : "대기 중"}
                </span>
              </div>

              <div className="clock-stage">
                <div className="analog-face">
                  {Array.from({ length: 12 }, (_, i) => (
                    <span
                      key={i}
                      className="hour-tick"
                      style={{ transform: `rotate(${i * 30}deg)` }}
                    />
                  ))}
                  <div
                    className="needle"
                    style={{
                      width: 3.5,
                      height: "23.3%", // 반지름의 47%
                      background: "#0f172a",
                      marginLeft: -1.75,
                      transform: `rotate(${hourDeg}deg)`,
                    }}
                  />
                  <div
                    className="needle"
                    style={{
                      width: 2.5,
                      height: "33%", // 반지름의 66%
                      background: "#059669",
                      marginLeft: -1.25,
                      transform: `rotate(${minuteDeg}deg)`,
                    }}
                  />
                  <div
                    className="needle"
                    style={{
                      width: 2,
                      height: "39.8%", // 반지름의 80%
                      background: "#ef4444",
                      marginLeft: -1,
                      transform: `rotate(${secondDeg}deg)`,
                    }}
                  />
                  <div className="center-hub" />
                </div>

                <div className="digital-readout">
                  <div className="digit-segment">
                    {String(h).padStart(2, "0")}
                  </div>
                  <span className="colon-mark">:</span>
                  <div className="digit-segment">
                    {String(m).padStart(2, "0")}
                  </div>
                  <span className="colon-mark">:</span>
                  <div className="digit-segment">
                    {String(s).padStart(2, "0")}
                  </div>
                </div>

                <div className="timer-controls">
                  <button
                    type="button"
                    className={`timer-btn ${isRunning ? "is-running" : "is-idle"}`}
                    onClick={handleToggleTimer}
                    disabled={isTimerBusy}
                  >
                    {isTimerBusy
                      ? isRunning
                        ? "저장 중..."
                        : "시작 중..."
                      : isRunning
                        ? "정지하고 학습 기록에 저장"
                        : "집중 시작"}
                  </button>
                </div>
                <p className="timer-notice" aria-live="polite">
                  {timerNotice ||
                    (isRunning
                      ? "정지하면 측정한 시간이 학습 기록에 저장돼요"
                      : baseSeconds > 0
                        ? `오늘 학습 기록 ${formatStudyTotal(baseSeconds)}이 합쳐진 시간이에요`
                        : "")}
                </p>
              </div>
            </section>

            <section className="widget-card cheer-card">
              <div>
                <div className="widget-header">
                  <h2 className="widget-title">
                    {showAiCheer ? "AI 응원함" : "나의 응원함"}
                  </h2>
                  {showAiCheer && (
                    <span className="ai-badge" role="img" aria-label="AI">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 8V4H8" />
                        <rect x="4" y="8" width="16" height="12" rx="2" />
                        <path d="M2 14h2M20 14h2M9 13v2M15 13v2" />
                      </svg>
                    </span>
                  )}
                </div>

                <div className="ai-message-bubble">{cheerText}</div>
              </div>

              <button
                type="button"
                className="primary-action-btn"
                onClick={() => {
                  setCheerInput("");
                  setCheerModalOpen(true);
                }}
              >
                오늘의 응원 적기
              </button>
            </section>
          </aside>
        </div>
      </div>

      {recordModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setRecordModalOpen(false)}
        >
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">
              {currentMonth}월 {activeDay}일 기록
            </h3>
            <p className="modal-desc">
              오늘의 기분을 선택하고 한 줄 회고를 남겨 보세요.
            </p>

            <div className="mood-selector-row">
              {["good", "normal", "bad"].map((moodType) => {
                const meta = moodMeta[moodType];
                const selected = activeEntry?.mood === moodType;
                return (
                  <button
                    key={moodType}
                    type="button"
                    className="mood-card-btn"
                    disabled={isSavingMood}
                    style={
                      selected
                        ? {
                            borderColor: meta.color,
                            background: meta.bg,
                            color: meta.text,
                          }
                        : undefined
                    }
                    onClick={() => handleSaveMood(moodType)}
                  >
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        background: meta.color,
                      }}
                    />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>

            <textarea
              className="memo-field"
              placeholder="오늘 하루를 한 줄로 기록해 보세요."
              value={memoInput}
              onChange={(e) => setMemoInput(e.target.value)}
            />

            <div className="modal-footer-actions">
              <button
                type="button"
                className="delete-record-btn"
                disabled={isSavingMood}
                onClick={() => handleSaveMood(null)}
              >
                기록 삭제
              </button>
              <button
                type="button"
                className="close-teal-btn"
                disabled={isSavingMood}
                onClick={() => handleSaveMood(activeEntry?.mood || "normal")}
              >
                {isSavingMood ? "저장 중..." : "저장"}
              </button>
            </div>
          </div>
        </div>
      )}

      {cheerModalOpen && (
        <div className="modal-backdrop" onClick={closeCheerModal}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">오늘의 응원 적기</h3>
            <p className="modal-desc">
              오늘 나에게 건네고 싶은 한마디를 적어 보세요.
            </p>

            <form onSubmit={handleSaveCheer}>
              <textarea
                className="memo-field cheer-field"
                value={cheerInput}
                onChange={(e) => setCheerInput(e.target.value)}
                placeholder={cheerText}
              />
              {cheerError && (
                <p className="modal-desc" role="alert">
                  {cheerError}
                </p>
              )}

              <div className="modal-footer-actions">
                <button
                  type="button"
                  className="delete-record-btn"
                  onClick={closeCheerModal}
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="close-teal-btn"
                  disabled={isSavingCheer}
                >
                  {isSavingCheer ? "저장 중..." : "저장"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
