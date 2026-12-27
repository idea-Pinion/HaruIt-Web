import React, { useState, useEffect } from "react";
import Header from "./Header";
import {
  getStudyRecords,
  createStudyRecord,
  deleteStudyRecord,
} from "./api/study";
import { demoDeleteBlockedMessage } from "./demo/demoMode";

// 서버 과목 최대 길이. "과목 - 메모" 전체가 이 안에 들어가야 한다
const SUBJECT_MAX_LENGTH = 30;

const SUBJECT_TAGS = [
  {
    id: "dev",
    label: "개발",
    aliases: ["프론트엔드·개발"], // 이전 이름으로 저장된 기록도 이 과목으로 표시
    color: "#10b981",
    bg: "#ecfdf5",
    text: "#047857",
  },
  {
    id: "algo",
    label: "알고리즘·CS",
    color: "#0ea5e9",
    bg: "#f0f9ff",
    text: "#0369a1",
  },
  {
    id: "lang",
    label: "자격증",
    aliases: ["어학·영어"], // 이전 이름으로 저장된 기록도 이 과목으로 표시
    color: "#8b5cf6",
    bg: "#f5f3ff",
    text: "#5b21b6",
  },
  {
    id: "etc",
    label: "전공·과제",
    color: "#f59e0b",
    bg: "#fffbeb",
    text: "#b45309",
  },
];

// 메인 화면 집중 타이머로 저장된 기록 (선택지에는 없고 표시용)
const TIMER_TAG = {
  id: "timer",
  label: "집중 타이머",
  color: "#64748b",
  bg: "#f1f5f9",
  text: "#334155",
};

// 저장된 과목 문자열("자격증" 또는 "자격증 - 메모")에서 과목을 찾는다. 예전 이름(aliases)도 인정
function findSubjectTag(subjectText) {
  const text = String(subjectText || "");
  if (text === TIMER_TAG.label || text.startsWith(`${TIMER_TAG.label} - `)) return TIMER_TAG;
  return (
    SUBJECT_TAGS.find((t) =>
      [t.label, ...(t.aliases || []), t.id].some(
        (name) => text === name || text.startsWith(`${name} - `),
      ),
    ) || SUBJECT_TAGS[0]
  );
}

const DAY_NAMES = ["월", "화", "수", "목", "금", "토", "일"];

function formatLocalDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getTodayDateString() {
  return formatLocalDate(new Date());
}

// 이번 주 월요일(YYYY-MM-DD) 계산
function getWeekStartDate() {
  const now = new Date();
  const day = now.getDay(); // 0(일) ~ 6(토)
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + diffToMonday,
  );
  return formatLocalDate(monday);
}

// 이번 주 월~일 날짜 목록 생성
function getCurrentWeekDates() {
  const mondayStr = getWeekStartDate();
  const [y, m, d] = mondayStr.split("-").map(Number);
  const todayStr = getTodayDateString();

  return DAY_NAMES.map((dayLabel, idx) => {
    const dt = new Date(y, m - 1, d + idx);
    const fullDate = formatLocalDate(dt);
    const shortDate = `${dt.getMonth() + 1}/${dt.getDate()}`;
    return {
      day: fullDate === todayStr ? `${dayLabel} (오늘)` : dayLabel,
      date: shortDate,
      fullDate,
      isToday: fullDate === todayStr,
    };
  });
}

function getTodayDisplayLabel() {
  const now = new Date();
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 (${days[now.getDay()]})`;
}

export default function StudyPage({ onNavigate }) {
  const [subject, setSubject] = useState("dev");
  const [startTime, setStartTime] = useState("14:00");
  const [endTime, setEndTime] = useState("16:30");
  const [memo, setMemo] = useState("");
  // 선택한 과목 이름과 " - "를 뺀 만큼만 메모를 받는다 (서버 과목 최대 30자)
  const memoMaxLength =
    SUBJECT_MAX_LENGTH -
    `${(SUBJECT_TAGS.find((t) => t.id === subject) || SUBJECT_TAGS[0]).label} - `.length;
  const [dailyGoalHours] = useState(6);
  const [isLoading, setIsLoading] = useState(false);

  const [allWeekRecords, setAllWeekRecords] = useState([]);

  const todayStr = getTodayDateString();

  const calcMinutes = (s, e) => {
    if (!s || !e) return 0;
    const [sh, sm] = s.split(":").map(Number);
    const [eh, em] = e.split(":").map(Number);
    let diff = eh * 60 + em - (sh * 60 + sm);
    if (diff <= 0) diff += 24 * 60;
    return diff;
  };

  const formatDuration = (mins) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}분`;
    if (m === 0) return `${h}시간`;
    return `${h}시간 ${m}분`;
  };

  const applyPresetMinutes = (addMins) => {
    const [sh, sm] = startTime.split(":").map(Number);
    const total = (sh * 60 + sm + addMins) % (24 * 60);
    const nh = String(Math.floor(total / 60)).padStart(2, "0");
    const nm = String(total % 60).padStart(2, "0");
    setEndTime(`${nh}:${nm}`);
  };

  // 서버에서 주간 공부 기록 불러오기
  const fetchRecords = async () => {
    try {
      const weekStart = getWeekStartDate();
      const data = await getStudyRecords(weekStart);

      const mapped = data.map((rec) => {
        const matchedTag = findSubjectTag(rec.subject);
        return {
          id: rec.recordId,
          studyDate: rec.studyDate,
          subject: matchedTag.id,
          rawSubject: rec.subject,
          startTime: "-",
          endTime: "-",
          minutes: rec.minutes || 0,
          memo: rec.subject || "집중 학습 세션 완료",
        };
      });

      setAllWeekRecords(mapped);
    } catch (err) {
      console.error("공부 기록 불러오기 에러:", err);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  // 서버에 공부 기록 저장 (POST)
  const handleAddStudy = async (e) => {
    e.preventDefault();
    const mins = calcMinutes(startTime, endTime);
    if (mins <= 0) return;

    const selectedTag =
      SUBJECT_TAGS.find((t) => t.id === subject) || SUBJECT_TAGS[0];
    // 메모를 쓴 뒤 과목을 바꿔도 서버 제한(30자)을 넘지 않게 자른다
    const subjectText = memo.trim()
      ? `${selectedTag.label} - ${memo.trim()}`.slice(0, SUBJECT_MAX_LENGTH)
      : selectedTag.label;

    setIsLoading(true);
    try {
      await createStudyRecord({
        studyDate: todayStr,
        subject: subjectText,
        minutes: mins,
      });
      setMemo("");
      await fetchRecords();
    } catch (err) {
      alert("공부 기록 저장에 실패했어요. 콘솔 에러를 확인해 주세요.");
      console.error("공부 저장 에러:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // 서버에서 공부 기록 삭제 (DELETE)
  const handleDelete = async (id) => {
    // 시연 중 원래 기록이면 확인 창 없이 바로 안내한다
    const blocked = demoDeleteBlockedMessage("study", id);
    if (blocked) {
      alert(blocked);
      return;
    }
    if (!window.confirm("이 학습 기록을 삭제할까요?")) return;
    try {
      await deleteStudyRecord(id);
      setAllWeekRecords((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      alert(err?.message || "공부 기록 삭제에 실패했어요.");
      console.error("공부 삭제 에러:", err);
    }
  };

  // 오늘 기록만 필터링
  const studyList = allWeekRecords.filter((r) => r.studyDate === todayStr);

  const totalTodayMins = studyList.reduce((acc, cur) => acc + cur.minutes, 0);
  const totalTodayHours = Math.round((totalTodayMins / 60) * 10) / 10;
  const goalProgress = Math.min(
    100,
    Math.round((totalTodayHours / dailyGoalHours) * 100),
  );

  // 이번 주 요일별 합계 계산
  const weekDays = getCurrentWeekDates().map((d) => {
    const dayMins = allWeekRecords
      .filter((r) => r.studyDate === d.fullDate)
      .reduce((acc, cur) => acc + cur.minutes, 0);
    const hours = Math.round((dayMins / 60) * 10) / 10;
    return {
      ...d,
      hours,
      target: dailyGoalHours,
    };
  });

  const weeklyTotalHours = weekDays.reduce((acc, d) => acc + d.hours, 0);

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
          max-width: 1480px;
          margin: 0 auto;
          padding: 28px 32px 52px;
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .welcome-strip {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 24px;
          text-align: left;
        }

        .page-title {
          font-size: 24px;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.5px;
          text-align: left;
          margin: 0;
        }

        .page-subtitle {
          font-size: 14px;
          color: #64748b;
          margin-top: 6px;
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

        .dashboard-grid {
          display: grid;
          grid-template-columns: 420px minmax(0, 1fr);
          gap: 24px;
          margin-bottom: 24px;
          align-items: start;
        }

        .board-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          padding: 24px 26px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03), 0 8px 24px rgba(15, 23, 42, 0.03);
        }

        .board-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 14px;
          margin-bottom: 18px;
          border-bottom: 1px solid #f1f5f9;
        }

        .board-title {
          font-size: 17px;
          font-weight: 800;
          color: #0f172a;
          text-align: left;
        }

        .board-badge {
          font-size: 12.5px;
          font-weight: 700;
          color: #059669;
          background: #ecfdf5;
          padding: 4px 11px;
          border-radius: 99px;
        }

        .form-col {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .label-sm {
          display: block;
          font-size: 13px;
          font-weight: 700;
          color: #334155;
          margin-bottom: 7px;
          text-align: left;
        }

        .tag-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 8px;
        }

        .tag-btn {
          height: 40px;
          padding: 0 12px;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
          background: #f8fafc;
          font-size: 13px;
          font-weight: 600;
          color: #475569;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
          transition: all 0.15s;
        }
        .tag-btn:hover {
          background: #ffffff;
          border-color: #cbd5e1;
        }
        .tag-btn.selected {
          background: #f0fdf7;
          border-color: #4ecb96;
          color: #065f46;
          font-weight: 700;
        }

        .time-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .web-input {
          width: 100%;
          height: 46px;
          padding: 0 12px;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          font-size: 14px;
          font-weight: 700;
          color: #0f172a;
          background: #ffffff;
        }
        .web-input:focus {
          outline: none;
          border-color: #4ecb96;
          box-shadow: 0 0 0 3px rgba(78, 203, 150, 0.15);
        }

        .preset-row {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 8px;
        }

        .preset-label {
          font-size: 11.5px;
          color: #64748b;
          margin-right: 4px;
        }

        .preset-chip {
          padding: 4px 9px;
          border-radius: 7px;
          border: 1px solid #e2e8f0;
          background: #f8fafc;
          font-size: 11.5px;
          font-weight: 600;
          color: #475569;
          cursor: pointer;
        }
        .preset-chip:hover {
          border-color: #4ecb96;
          color: #059669;
          background: #ecfdf5;
        }

        .web-textarea {
          width: 100%;
          height: 82px;
          padding: 11px 12px;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          font-size: 13.5px;
          color: #0f172a;
          resize: none;
          line-height: 1.45;
        }
        .web-textarea:focus {
          outline: none;
          border-color: #4ecb96;
          box-shadow: 0 0 0 3px rgba(78, 203, 150, 0.15);
        }

        .primary-action-btn {
          width: 100%;
          height: 48px;
          border: none;
          border-radius: 12px;
          background: #4ecb96;
          color: #ffffff;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s;
        }
        .primary-action-btn:hover:not(:disabled) {
          background: #3ab984;
        }
        .primary-action-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .goal-progress-box {
          background: #f8faf9;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 14px 16px;
          margin-bottom: 18px;
        }

        .goal-row-top {
          display: flex;
          justify-content: space-between;
          font-size: 13px;
          font-weight: 700;
          margin-bottom: 8px;
        }

        .progress-track {
          width: 100%;
          height: 8px;
          background: #e2e8f0;
          border-radius: 99px;
          overflow: hidden;
        }

        .progress-fill {
          height: 100%;
          background: #4ecb96;
          border-radius: 99px;
          transition: width 0.25s ease;
        }

        .log-table {
          width: 100%;
          border-collapse: collapse;
        }

        .log-table th {
          text-align: left;
          font-size: 12px;
          font-weight: 700;
          color: #64748b;
          padding: 10px 12px;
          border-bottom: 1px solid #e2e8f0;
          background: #fafcfb;
        }

        .log-table td {
          text-align: left;
          padding: 14px 12px;
          border-bottom: 1px solid #f1f5f9;
          font-size: 13.5px;
          vertical-align: middle;
        }

        .log-table tr:hover td {
          background: #fafcfb;
        }

        .subj-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 3px 9px;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 700;
          white-space: nowrap;
        }

        .dur-badge {
          font-weight: 800;
          color: #059669;
          background: #ecfdf5;
          padding: 3px 8px;
          border-radius: 6px;
          font-size: 12.5px;
          white-space: nowrap;
        }

        .row-del {
          border: none;
          background: transparent;
          color: #94a3b8;
          font-size: 12.5px;
          font-weight: 700;
          padding: 5px 8px;
          border-radius: 7px;
          cursor: pointer;
        }
        .row-del:hover {
          color: #e11d48;
          background: #fff1f2;
        }

        .weekly-grid {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 12px;
        }

        .day-stat-card {
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 14px;
          background: #fafcfb;
          display: flex;
          flex-direction: column;
          gap: 8px;
          text-align: left;
        }
        .day-stat-card.today {
          background: #f0fdf7;
          border-color: #4ecb96;
        }

        .ds-head {
          display: flex;
          justify-content: space-between;
          font-size: 12.5px;
          font-weight: 700;
          color: #475569;
        }
        .day-stat-card.today .ds-head {
          color: #059669;
        }

        .ds-hours {
          font-size: 18px;
          font-weight: 800;
          color: #0f172a;
          font-variant-numeric: tabular-nums;
        }

        .ds-mini-bar {
          width: 100%;
          height: 6px;
          background: #e2e8f0;
          border-radius: 99px;
          overflow: hidden;
        }

        .ds-mini-fill {
          height: 100%;
          background: #4ecb96;
          border-radius: 99px;
        }

        @media (max-width: 1024px) {
          /* minmax(0, …): 카드 안 내용 때문에 카드가 화면보다 넓어지지 않게 */
          .dashboard-grid {
            grid-template-columns: minmax(0, 1fr);
          }
          .weekly-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .page-container {
            padding: 20px 16px 40px;
          }
        }
        @media (max-width: 640px) {
          .tag-grid,
          .time-grid-2 {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .board-card { padding: 22px 18px; }
        }
      `}</style>

      <Header activeNav="record" onNavigate={onNavigate} />

      <div className="page-container">
        <div className="welcome-strip">
          <div style={{ textAlign: "left" }}>
            <h1 className="page-title">오늘의 학습을 기록해 보세요</h1>
            <p className="page-subtitle">
              과목별 집중 시간을 기록하고 주간 학습 목표 달성 현황을 관리할 수
              있습니다.
            </p>
          </div>

          <div className="kpi-row">
            <div className="kpi-chip">
              <span>오늘 누적</span>
              <strong>{formatDuration(totalTodayMins)}</strong>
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
                <span>목표 달성</span>
                <strong>{goalProgress}%</strong>
              </span>
              <span style={{ color: "#e2e8f0" }}>|</span>
              <span className="kpi-mood-item">
                <span>이번 주 총</span>
                <strong>{weeklyTotalHours.toFixed(1)}시간</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          <section className="board-card">
            <div className="board-header">
              <h2 className="board-title">새 학습 세션 기록</h2>
              <span className="board-badge">
                예상 {formatDuration(calcMinutes(startTime, endTime))}
              </span>
            </div>

            <form className="form-col" onSubmit={handleAddStudy}>
              <div>
                <label className="label-sm">학습 영역 / 태그</label>
                <div className="tag-grid">
                  {SUBJECT_TAGS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`tag-btn ${subject === t.id ? "selected" : ""}`}
                      onClick={() => setSubject(t.id)}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: t.color,
                        }}
                      />
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="time-grid-2">
                  <div>
                    <label className="label-sm">시작 시간</label>
                    <input
                      type="time"
                      className="web-input"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label-sm">종료 시간</label>
                    <input
                      type="time"
                      className="web-input"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </div>
                </div>
                <div className="preset-row">
                  <span className="preset-label">빠른 설정:</span>
                  {[
                    { label: "+30분", mins: 30 },
                    { label: "+1시간", mins: 60 },
                    { label: "+2시간", mins: 120 },
                    { label: "+3시간", mins: 180 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      className="preset-chip"
                      onClick={() => applyPresetMinutes(p.mins)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label-sm">학습 내용 및 회고</label>
                <textarea
                  className="web-textarea"
                  placeholder="오늘 공부한 핵심 내용이나 회고를 남겨보세요 (예: 리액트 상태 관리 실습)"
                  value={memo}
                  maxLength={memoMaxLength}
                  onChange={(e) => setMemo(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="primary-action-btn"
                disabled={isLoading}
              >
                {isLoading
                  ? "저장 중..."
                  : `학습 세션 저장 (${formatDuration(calcMinutes(startTime, endTime))})`}
              </button>
            </form>
          </section>

          <section className="board-card">
            <div className="board-header">
              <h2 className="board-title">
                오늘의 학습 로그 ({studyList.length}건)
              </h2>
              <span className="board-badge">{getTodayDisplayLabel()}</span>
            </div>

            <div className="goal-progress-box">
              <div className="goal-row-top">
                <span style={{ color: "#334155" }}>
                  일일 목표 달성률 ({totalTodayHours}h / {dailyGoalHours}h)
                </span>
                <span style={{ color: "#059669" }}>{goalProgress}%</span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${goalProgress}%` }}
                />
              </div>
            </div>

            {studyList.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "56px 0",
                  color: "#94a3b8",
                  fontSize: 14,
                }}
              >
                아직 기록된 학습 세션이 없습니다. 좌측에서 첫 세션을 추가해
                보세요.
              </div>
            ) : (
              <table className="log-table">
                <thead>
                  <tr>
                    <th>영역</th>
                    <th>소요 시간</th>
                    <th>학습 내용</th>
                    <th style={{ textAlign: "right" }}>관리</th>
                  </tr>
                </thead>
                <tbody>
                  {studyList.map((item) => {
                    const tagInfo =
                      [...SUBJECT_TAGS, TIMER_TAG].find((t) => t.id === item.subject) ||
                      SUBJECT_TAGS[0];
                    return (
                      <tr key={item.id}>
                        <td>
                          <span
                            className="subj-pill"
                            style={{
                              backgroundColor: tagInfo.bg,
                              color: tagInfo.text,
                            }}
                          >
                            {tagInfo.label}
                          </span>
                        </td>
                        <td>
                          <span className="dur-badge">
                            {formatDuration(item.minutes)}
                          </span>
                        </td>
                        <td style={{ color: "#475569", lineHeight: 1.4 }}>
                          {item.memo}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            className="row-del"
                            onClick={() => handleDelete(item.id)}
                          >
                            삭제
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <section className="board-card">
          <div className="board-header">
            <h2 className="board-title">주간 학습 현황 (이번 주)</h2>
            <span className="board-badge">
              일일 권장 목표: {dailyGoalHours}시간
            </span>
          </div>

          <div className="weekly-grid">
            {weekDays.map((w) => {
              const pct = Math.min(100, Math.round((w.hours / w.target) * 100));
              return (
                <div
                  key={w.day}
                  className={`day-stat-card ${w.isToday ? "today" : ""}`}
                >
                  <div className="ds-head">
                    <span>{w.day}</span>
                    <span>{w.date}</span>
                  </div>
                  <div className="ds-hours">
                    {w.hours > 0 ? `${w.hours}h` : "-"}
                  </div>
                  <div className="ds-mini-bar">
                    <div
                      className="ds-mini-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span
                    style={{
                      fontSize: 11.5,
                      color: "#64748b",
                      fontWeight: 600,
                    }}
                  >
                    {w.hours > 0 ? `목표의 ${pct}%` : "기록 없음"}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
