import React, { useState, useEffect, useCallback } from "react";
import Header from "./Header";
import { getHomeMessage, getDailySummary } from "./api/home";
import {
  getConditionRecords,
  createConditionRecord,
  updateConditionRecord,
  deleteConditionRecord,
} from "./api/condition";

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

export default function MainPage({ onNavigate }) {
  const now = new Date();
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth() + 1;
  const todayDate = now.getDate();
  const todayStr = formatLocalDate(now);

  const [currentMonth, setCurrentMonth] = useState(todayMonth);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDay, setActiveDay] = useState(todayDate);

  // 타이머 / 시계 상태
  const [totalSeconds, setTotalSeconds] = useState(2 * 3600 + 11 * 60 + 32);
  const [isRunning, setIsRunning] = useState(true);

  // 모달 상태
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [cheerModalOpen, setCheerModalOpen] = useState(false);
  const [memoInput, setMemoInput] = useState("");
  const [cheerInput, setCheerInput] = useState("");
  const [aiCheerText, setAiCheerText] = useState(
    "오늘도 차근차근 기록을 채워가고 있네요! 작은 루틴이 모여 단단한 내일을 만듭니다.",
  );
  const [isAiGenerated, setIsAiGenerated] = useState(true);

  const [moodData, setMoodData] = useState({});
  const [recordIdMap, setRecordIdMap] = useState({});
  const [isSavingMood, setIsSavingMood] = useState(false);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setTotalSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  // 홈 메시지 & 오늘 일별 요약 조회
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
            setTotalSeconds(Math.round(studyMinutes * 60));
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

  // 현재 월의 주간 컨디션 기록 조회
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

  const firstDay = new Date(todayYear, currentMonth - 1, 1).getDay();
  const lastDate = new Date(todayYear, currentMonth, 0).getDate();
  const totalCells = firstDay + lastDate > 35 ? 42 : 35;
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
          await deleteConditionRecord(existingId);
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

  const handleSaveCheer = (e) => {
    e.preventDefault();
    if (cheerInput.trim()) {
      setAiCheerText(cheerInput.trim());
      setIsAiGenerated(false);
    }
    setCheerInput("");
    setCheerModalOpen(false);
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

  return (
    <div className="app-root">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');

        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
        }

        html, body, #root {
          width: 100%;
          min-height: 100vh;
          background-color: #f8faf9;
          color: #0f172a;
          -webkit-font-smoothing: antialiased;
        }

        .app-root {
          width: 100%;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }

        .page-container {
          width: 100%;
          max-width: 1320px;
          margin: 0 auto;
          padding: 28px 32px 52px;
        }

        .welcome-strip {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 24px;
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
          text-align: left;
          margin: 0;
        }

        .page-subtitle {
          font-size: 14px;
          color: #64748b;
          margin-top: 6px;
          line-height: 1.4;
          text-align: left;
        }

        .kpi-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
        }

        .kpi-chip {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          padding: 8px 14px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 13px;
          color: #475569;
        }

        .kpi-chip strong {
          color: #0f172a;
          font-weight: 700;
        }

        .kpi-mood-item {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .content-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 340px;
          gap: 24px;
          align-items: start;
        }

        .calendar-box {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03), 0 8px 24px rgba(15, 23, 42, 0.03);
          overflow: hidden;
        }

        .cal-toolbar {
          padding: 18px 24px;
          border-bottom: 1px solid #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }

        .cal-controls {
          display: flex;
          align-items: center;
          gap: 8px;
          position: relative;
        }

        .icon-nav-btn {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          color: #475569;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.15s;
        }
        .icon-nav-btn:hover {
          background: #f8fafc;
          color: #0f172a;
        }

        .month-trigger {
          height: 34px;
          padding: 0 14px;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          font-size: 16px;
          font-weight: 700;
          color: #0f172a;
          display: flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
        }
        .month-trigger:hover {
          background: #f8fafc;
        }

        .month-popover {
          position: absolute;
          top: 42px;
          left: 0;
          width: 210px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 8px;
          box-shadow: 0 12px 28px rgba(15, 23, 42, 0.12);
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 4px;
          z-index: 30;
        }

        .month-cell-btn {
          border: none;
          background: transparent;
          padding: 7px 4px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          color: #334155;
          cursor: pointer;
        }
        .month-cell-btn:hover, .month-cell-btn.active {
          background: #ecfdf5;
          color: #059669;
        }

        .legend-dots-only {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #f8fafc;
          padding: 7px 12px;
          border-radius: 99px;
          border: 1px solid #f1f5f9;
        }

        .color-only-dot {
          width: 11px;
          height: 11px;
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
          padding: 11px 0;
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
        }

        .day-box {
          min-width: 0;
          height: 102px;
          padding: 10px 11px;
          border-right: 1px solid #f1f5f9;
          border-bottom: 1px solid #f1f5f9;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
          background: #ffffff;
          transition: background 0.15s ease;
        }

        .day-box:nth-child(7n) { border-right: none; }
        .day-box.blank { background: #fcfdfd; }
        .day-box.sun-col { background: #fffafb; }
        .day-box.sat-col { background: #fafcff; }

        .day-box.clickable {
          cursor: pointer;
        }
        .day-box.clickable:hover {
          background: #f4fbf8;
        }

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
          font-size: 13.5px;
          font-weight: 600;
          color: #334155;
        }
        .day-box.sun-col .day-digit { color: #e11d48; }
        .day-box.sat-col .day-digit { color: #2563eb; }

        .day-box.selected-box .day-digit {
          background: #4ecb96;
          color: #ffffff;
          width: 22px;
          height: 22px;
          border-radius: 7px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 12.5px;
          font-weight: 700;
        }

        .mood-pill-mini {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          border-radius: 99px;
        }

        .empty-ring {
          width: 11px;
          height: 11px;
          border-radius: 50%;
          border: 1.5px dashed #cbd5e1;
        }

        .day-note {
          font-size: 11.5px;
          color: #64748b;
          line-height: 1.35;
          text-align: left;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          word-break: keep-all;
        }

        .quick-add-btn {
          position: absolute;
          bottom: 8px;
          right: 8px;
          width: 22px;
          height: 22px;
          border-radius: 6px;
          background: #4ecb96;
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 6px rgba(78, 203, 150, 0.35);
        }

        .side-col {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .widget-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          padding: 22px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03), 0 8px 24px rgba(15, 23, 42, 0.03);
        }

        .widget-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 14px;
        }

        .widget-title {
          font-size: 15px;
          font-weight: 700;
          color: #0f172a;
        }

        .live-badge {
          font-size: 11px;
          font-weight: 700;
          color: #059669;
          background: #ecfdf5;
          padding: 3px 8px;
          border-radius: 6px;
        }

        .clock-stage {
          background: linear-gradient(180deg, #f0fdf7 0%, #e6f9f0 100%);
          border: 1px solid #d1fae5;
          border-radius: 16px;
          padding: 22px 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .analog-face {
          width: 184px;
          height: 184px;
          border-radius: 50%;
          background: #ffffff;
          border: 1px solid #d1fae5;
          box-shadow: 0 6px 18px rgba(6, 78, 59, 0.06);
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .hour-tick {
          position: absolute;
          width: 2px;
          height: 6px;
          background: #cbd5e1;
          top: 9px;
          left: 50%;
          margin-left: -1px;
          transform-origin: 50% 83px;
        }

        .needle {
          position: absolute;
          bottom: 50%;
          left: 50%;
          transform-origin: bottom center;
          border-radius: 4px;
        }

        .center-hub {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #064e3b;
          border: 2px solid #ffffff;
          z-index: 5;
        }

        .digital-readout {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 18px;
        }

        .digit-segment {
          width: 66px;
          height: 58px;
          background: #ffffff;
          border: 1px solid #d1fae5;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 26px;
          font-weight: 800;
          color: #064e3b;
          font-variant-numeric: tabular-nums;
          box-shadow: 0 2px 6px rgba(6, 78, 59, 0.04);
        }

        .colon-mark {
          font-size: 20px;
          font-weight: 800;
          color: #4ecb96;
        }

        .timer-controls {
          display: flex;
          gap: 8px;
          margin-top: 14px;
          width: 100%;
        }

        .timer-btn {
          flex: 1;
          padding: 8px 0;
          border-radius: 10px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          font-size: 12.5px;
          font-weight: 600;
          color: #334155;
          cursor: pointer;
          transition: all 0.15s;
        }
        .timer-btn:hover {
          background: #f8fafc;
          border-color: #94a3b8;
        }

        .ai-message-bubble {
          background: #f8fafc;
          border: 1px solid #f1f5f9;
          border-radius: 14px;
          padding: 11px 14px;
          font-size: 13.5px;
          color: #334155;
          line-height: 1.4;
          letter-spacing: -0.2px;
          word-break: keep-all;
          text-align: left;
          margin-bottom: 12px;
        }

        .primary-action-btn {
          width: 100%;
          padding: 11px 16px;
          border-radius: 12px;
          border: none;
          background: #4ecb96;
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s;
        }
        .primary-action-btn:hover {
          background: #3ab984;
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
          transition: all 0.15s;
        }
        .mood-card-btn:hover:not(:disabled) {
          border-color: #4ecb96;
          background: #f0fdf7;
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
        .memo-field:focus {
          outline: none;
          border-color: #4ecb96;
          box-shadow: 0 0 0 3px rgba(78, 203, 150, 0.15);
        }

        .modal-footer-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 8px;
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
          transition: color 0.15s ease, background-color 0.15s ease;
        }
        .delete-record-btn:hover:not(:disabled) {
          color: #e11d48;
          background-color: #fff1f2;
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
          transition: all 0.15s ease;
        }
        .close-teal-btn:hover {
          background: #0e7490;
          color: #ffffff;
        }

        @media (max-width: 1024px) {
          .content-grid {
            grid-template-columns: 1fr;
          }
          .page-container {
            padding: 20px 16px 40px;
          }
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
                  className="icon-nav-btn"
                  onClick={() => setCurrentMonth((m) => (m === 1 ? 12 : m - 1))}
                  title="이전 달"
                >
                  ‹
                </button>
                <button
                  className="month-trigger"
                  onClick={() => setMenuOpen(!menuOpen)}
                >
                  <span>
                    {todayYear}년 {currentMonth}월
                  </span>
                  <span style={{ fontSize: 12, color: "#64748b" }}>▾</span>
                </button>
                <button
                  className="icon-nav-btn"
                  onClick={() => setCurrentMonth((m) => (m === 12 ? 1 : m + 1))}
                  title="다음 달"
                >
                  ›
                </button>

                {menuOpen && (
                  <div className="month-popover">
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                      <button
                        key={m}
                        className={`month-cell-btn ${
                          m === currentMonth ? "active" : ""
                        }`}
                        onClick={() => {
                          setCurrentMonth(m);
                          setMenuOpen(false);
                        }}
                      >
                        {m}월
                      </button>
                    ))}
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

            <div className="days-table">
              {cells.map((day, idx) => {
                const col = idx % 7;
                const isValid = day >= 1 && day <= lastDate;
                const key = `${currentMonth}-${day}`;
                const entry = moodData[key];
                const isSelected = isValid && day === activeDay;
                const meta = entry?.mood ? moodMeta[entry.mood] : null;

                if (!isValid) {
                  return <div key={idx} className="day-box blank" />;
                }

                return (
                  <div
                    key={idx}
                    onClick={() => openDayEditor(day)}
                    className={`day-box clickable ${
                      col === 0 ? "sun-col" : col === 6 ? "sat-col" : ""
                    } ${isSelected ? "selected-box" : ""}`}
                  >
                    <div className="day-head">
                      <span className="day-digit">{day}</span>
                      {meta ? (
                        <span
                          className="mood-pill-mini"
                          style={{ backgroundColor: meta.bg }}
                        >
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              backgroundColor: meta.color,
                            }}
                          />
                        </span>
                      ) : (
                        <span className="empty-ring" />
                      )}
                    </div>

                    <div className="day-note">{entry?.memo || ""}</div>

                    {isSelected && <span className="quick-add-btn">+</span>}
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="side-col">
            <div className="widget-card">
              <div className="widget-header">
                <span className="widget-title">오늘의 집중 시간</span>
                <span className="live-badge">
                  {isRunning ? "● 측정 중" : "일시정지"}
                </span>
              </div>

              <div className="clock-stage">
                <div className="analog-face">
                  {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(
                    (deg) => (
                      <span
                        key={deg}
                        className="hour-tick"
                        style={{ transform: `rotate(${deg}deg)` }}
                      />
                    ),
                  )}
                  <div
                    className="needle"
                    style={{
                      width: 4,
                      height: 46,
                      marginLeft: -2,
                      background: "#064e3b",
                      transform: `rotate(${(h % 12) * 30 + m * 0.5}deg)`,
                    }}
                  />
                  <div
                    className="needle"
                    style={{
                      width: 2.5,
                      height: 66,
                      marginLeft: -1.25,
                      background: "#059669",
                      transform: `rotate(${m * 6}deg)`,
                    }}
                  />
                  <div
                    className="needle"
                    style={{
                      width: 1.5,
                      height: 74,
                      marginLeft: -0.75,
                      background: "#f43f5e",
                      transform: `rotate(${s * 6}deg)`,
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
                    className="timer-btn"
                    onClick={() => setIsRunning(!isRunning)}
                  >
                    {isRunning ? "일시정지" : "다시 시작"}
                  </button>
                  <button
                    className="timer-btn"
                    onClick={() => setTotalSeconds(0)}
                  >
                    초기화
                  </button>
                </div>
              </div>
            </div>

            <div className="widget-card">
              <div className="widget-header">
                <span className="widget-title">AI 응원함</span>
                <span className="live-badge">
                  {isAiGenerated ? "AI" : "DAILY"}
                </span>
              </div>

              <div className="ai-message-bubble">{aiCheerText}</div>

              <button
                className="primary-action-btn"
                onClick={() => setCheerModalOpen(true)}
              >
                오늘의 응원 적기
              </button>
            </div>
          </aside>
        </div>
      </div>

      {recordModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setRecordModalOpen(false)}
        >
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
              {currentMonth}월 {activeDay}일 하루 기록
            </h3>
            <p style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>
              오늘의 컨디션과 짧은 회고를 남겨보세요.
            </p>

            <textarea
              className="memo-field"
              placeholder="오늘 가장 기억에 남는 일은 무엇인가요?"
              value={memoInput}
              onChange={(e) => setMemoInput(e.target.value)}
            />

            <div className="mood-selector-row">
              {Object.entries(moodMeta).map(([key, info]) => (
                <button
                  key={key}
                  type="button"
                  className="mood-card-btn"
                  disabled={isSavingMood}
                  onClick={() => handleSaveMood(key)}
                >
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: "50%",
                      backgroundColor: info.color,
                    }}
                  />
                  <span>{info.label}</span>
                </button>
              ))}
            </div>

            <div className="modal-footer-actions">
              <button
                type="button"
                className="delete-record-btn"
                disabled={isSavingMood}
                onClick={() => {
                  setMemoInput("");
                  handleSaveMood(null);
                }}
              >
                기록 삭제
              </button>
              <button
                type="button"
                className="close-teal-btn"
                onClick={() => setRecordModalOpen(false)}
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {cheerModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setCheerModalOpen(false)}
        >
          <form
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveCheer}
          >
            <h3 style={{ fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
              나에게 보내는 오늘의 응원
            </h3>
            <p style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>
              오늘 하루를 버텨낸 나에게 짧은 메시지를 남겨보세요.
            </p>

            <textarea
              className="memo-field"
              placeholder="예: 오늘도 끝까지 해낸 나, 정말 수고했어!"
              value={cheerInput}
              onChange={(e) => setCheerInput(e.target.value)}
            />

            <div className="modal-footer-actions" style={{ marginTop: 14 }}>
              <button
                type="button"
                className="delete-record-btn"
                onClick={() => setCheerModalOpen(false)}
              >
                취소
              </button>
              <button type="submit" className="close-teal-btn">
                저장하기
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
