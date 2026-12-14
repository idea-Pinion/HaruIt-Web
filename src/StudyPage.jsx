import React, { useState } from "react";

const SUBJECT_TAGS = [
  {
    id: "dev",
    label: "프론트엔드·개발",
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
    label: "어학·영어",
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

export default function StudyPage({ onNavigate }) {
  const [subject, setSubject] = useState("dev");
  const [startTime, setStartTime] = useState("14:00");
  const [endTime, setEndTime] = useState("16:30");
  const [memo, setMemo] = useState("");
  const [dailyGoalHours] = useState(6);

  const [studyList, setStudyList] = useState([
    {
      id: 1,
      subject: "dev",
      startTime: "11:00",
      endTime: "14:00",
      minutes: 180,
      memo: "중간에 살짝 졸았지만 그 뒤로는 리액트 컴포넌트 구조 잡고 집중해서 구현함",
    },
    {
      id: 2,
      subject: "algo",
      startTime: "09:00",
      endTime: "10:30",
      minutes: 90,
      memo: "BFS / DFS 기출 문제 3문제 풀이 및 시간복잡도 정리",
    },
  ]);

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

  const handleAddStudy = (e) => {
    e.preventDefault();
    const mins = calcMinutes(startTime, endTime);
    if (mins <= 0) return;

    const newRecord = {
      id: Date.now(),
      subject,
      startTime,
      endTime,
      minutes: mins,
      memo: memo.trim() || "집중 학습 세션 완료",
    };
    setStudyList([newRecord, ...studyList]);
    setMemo("");
  };

  const handleDelete = (id) => {
    setStudyList(studyList.filter((item) => item.id !== id));
  };

  const totalTodayMins = studyList.reduce((acc, cur) => acc + cur.minutes, 0);
  const totalTodayHours = Math.round((totalTodayMins / 60) * 10) / 10;
  const goalProgress = Math.min(
    100,
    Math.round((totalTodayHours / dailyGoalHours) * 100),
  );

  const weekDays = [
    { day: "일", date: "10/5", hours: 4.5, target: 6 },
    { day: "월", date: "10/6", hours: 6.0, target: 6 },
    { day: "화", date: "10/7", hours: 5.0, target: 6 },
    {
      day: "수 (오늘)",
      date: "10/8",
      hours: totalTodayHours,
      target: 6,
      isToday: true,
    },
    { day: "목", date: "10/9", hours: 0, target: 6 },
    { day: "금", date: "10/10", hours: 0, target: 6 },
    { day: "토", date: "10/11", hours: 0, target: 6 },
  ];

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

        /* 메인·수면 페이지와 100% 동일한 상단 GNB 헤더 */
        .header-bar {
          width: 100%;
          height: 68px;
          background: #ffffff;
          border-bottom: 1px solid #e5ece8;
          position: sticky;
          top: 0;
          z-index: 40;
          display: flex;
          justify-content: center;
          padding: 0 32px;
        }

        .header-inner {
          width: 100%;
          max-width: 1320px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .logo-group {
          display: flex;
          align-items: center;
          gap: 11px;
          cursor: pointer;
        }

        .logo-text {
          font-size: 22px;
          font-weight: 800;
          color: #4ecb96;
          letter-spacing: -0.5px;
        }

        .nav-links {
          display: flex;
          align-items: center;
          gap: 6px;
          height: 100%;
        }

        .nav-item {
          height: 100%;
          padding: 0 22px;
          border: none;
          background: transparent;
          font-size: 15px;
          font-weight: 600;
          color: #64748b;
          cursor: pointer;
          position: relative;
          display: flex;
          align-items: center;
          transition: color 0.15s;
        }

        .nav-item:hover {
          color: #0f172a;
        }

        .nav-item.active {
          color: #2eb880;
          font-weight: 700;
        }

        .nav-item.active::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 16px;
          right: 16px;
          height: 2.5px;
          background: #4ecb96;
          border-radius: 2px 2px 0 0;
        }

        .user-menu {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .my-pill {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 6px 14px;
          border-radius: 99px;
          border: 1px solid #bbf7d0;
          background: #f0fdf7;
          color: #065f46;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s;
        }
        .my-pill:hover {
          background: #dcfce7;
        }

        /* 메인·수면 페이지와 100% 동일한 컨테이너 & 상단 타이틀/KPI 스트립 */
        .page-container {
          width: 100%;
          max-width: 1320px;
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
        }

        .page-title {
          font-size: 24px;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.5px;
        }

        .page-subtitle {
          font-size: 14px;
          color: #64748b;
          margin-top: 4px;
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

        /* 메인 2단 대시보드 */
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
        }

        .board-badge {
          font-size: 12.5px;
          font-weight: 700;
          color: #059669;
          background: #ecfdf5;
          padding: 4px 11px;
          border-radius: 99px;
        }

        /* 좌측 학습 입력 폼 */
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
          height: 44px;
          padding: 0 12px;
          border-radius: 10px;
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
          border-radius: 10px;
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
          height: 46px;
          border: none;
          border-radius: 12px;
          background: #4ecb96;
          color: #ffffff;
          font-size: 14.5px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s;
        }
        .primary-action-btn:hover {
          background: #3ab984;
        }

        /* 우측 목표 프로그레스 + 테이블형 학습 로그 */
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

        /* 하단 주간 리포트 그리드 */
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
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
          .weekly-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .page-container {
            padding: 20px 16px 40px;
          }
          .header-bar {
            padding: 0 16px;
          }
        }
      `}</style>

      {/* 메인·수면 페이지와 100% 동일한 상단 GNB */}
      <header className="header-bar">
        <div className="header-inner">
          <div
            className="logo-group"
            onClick={() => onNavigate && onNavigate("main")}
          >
            <svg width="40" height="40" viewBox="0 0 72 72" fill="none">
              <rect
                x="8"
                y="15"
                width="48"
                height="45"
                rx="11"
                transform="rotate(-7 8 15)"
                fill="#4ecb96"
              />
              <rect
                x="14"
                y="25"
                width="37"
                height="28"
                rx="5"
                transform="rotate(-7 14 25)"
                fill="#ffffff"
              />
              <rect
                x="20"
                y="9"
                width="6"
                height="12"
                rx="3"
                transform="rotate(-7 20 9)"
                fill="#4ecb96"
              />
              <rect
                x="39"
                y="7"
                width="6"
                height="12"
                rx="3"
                transform="rotate(-7 39 7)"
                fill="#4ecb96"
              />
              <circle
                cx="54"
                cy="53"
                r="13"
                fill="#4ecb96"
                stroke="#ffffff"
                strokeWidth="3.2"
              />
              <path
                d="M49 53L52.5 56.5L59.5 49.5"
                stroke="#ffffff"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="logo-text">하루잇</span>
          </div>

          <nav className="nav-links">
            {["기록", "리포트", "목표"].map((tab) => (
              <button
                key={tab}
                className={`nav-item ${tab === "기록" ? "active" : ""}`}
                onClick={() => onNavigate && onNavigate("main")}
              >
                {tab}
              </button>
            ))}
          </nav>

          <div className="user-menu">
            <button
              className="my-pill"
              onClick={() => onNavigate && onNavigate("main")}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: "#4ecb96",
                }}
              />
              <span>MY</span>
            </button>
          </div>
        </div>
      </header>

      {/* 메인·수면 페이지와 100% 동일한 상단 타이틀 & KPI 스트립 */}
      <div className="page-container">
        <div className="welcome-strip">
          <div>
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

        {/* 메인 2단 대시보드 */}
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
                  onChange={(e) => setMemo(e.target.value)}
                />
              </div>

              <button type="submit" className="primary-action-btn">
                학습 세션 저장 (
                {formatDuration(calcMinutes(startTime, endTime))})
              </button>
            </form>
          </section>

          <section className="board-card">
            <div className="board-header">
              <h2 className="board-title">
                오늘의 학습 로그 ({studyList.length}건)
              </h2>
              <span className="board-badge">2026년 10월 8일 (수)</span>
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
                    <th>시간대</th>
                    <th>소요 시간</th>
                    <th>학습 메모</th>
                    <th style={{ textAlign: "right" }}>관리</th>
                  </tr>
                </thead>
                <tbody>
                  {studyList.map((item) => {
                    const tagInfo =
                      SUBJECT_TAGS.find((t) => t.id === item.subject) ||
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
                        <td
                          style={{
                            fontWeight: 700,
                            color: "#0f172a",
                            whiteSpace: "nowrap",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {item.startTime} - {item.endTime}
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

        {/* 하단 주간 학습 리포트 */}
        <section className="board-card">
          <div className="board-header">
            <h2 className="board-title">주간 학습 현황 (10월 1주차)</h2>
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
