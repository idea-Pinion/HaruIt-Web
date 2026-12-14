import React, { useState } from "react";

const DRINK_OPTIONS = [
  { name: "몬스터 에너지 (355ml)", mg: 100, category: "에너지 드링크" },
  { name: "핫식스 더킹", mg: 100, category: "에너지 드링크" },
  { name: "아메리카노 (1샷)", mg: 75, category: "커피" },
  { name: "아메리카노 (2샷)", mg: 150, category: "커피" },
  { name: "콜드브루 라떼", mg: 120, category: "커피" },
  { name: "녹차 / 말차라떼", mg: 60, category: "티·음료" },
];

export default function LifePage({ onNavigate }) {
  const [selectedDay, setSelectedDay] = useState("We");
  const [selectedDrink, setSelectedDrink] = useState(DRINK_OPTIONS[0].name);
  const [quantity, setQuantity] = useState(1);

  const [weeklyIntake, setWeeklyIntake] = useState({
    Su: [
      {
        id: 1,
        name: "몬스터 에너지 (355ml)",
        count: 1,
        mg: 100,
        time: "14:20",
      },
    ],
    Mo: [{ id: 2, name: "아메리카노 (2샷)", count: 1, mg: 150, time: "09:10" }],
    Tu: [
      { id: 3, name: "콜드브루 라떼", count: 1, mg: 120, time: "10:30" },
      { id: 31, name: "아메리카노 (2샷)", count: 1, mg: 150, time: "15:40" },
    ],
    We: [],
    Th: [{ id: 4, name: "아메리카노 (2샷)", count: 1, mg: 150, time: "11:00" }],
    Fr: [{ id: 5, name: "녹차 / 말차라떼", count: 1, mg: 60, time: "16:15" }],
    Sa: [{ id: 6, name: "콜드브루 라떼", count: 1, mg: 120, time: "13:00" }],
  });

  const dayList = [
    { key: "Su", label: "일요일 (10/5)", short: "일", date: "10/5" },
    { key: "Mo", label: "월요일 (10/6)", short: "월", date: "10/6" },
    { key: "Tu", label: "화요일 (10/7)", short: "화", date: "10/7" },
    {
      key: "We",
      label: "수요일 (10/8 · 오늘)",
      short: "수 (오늘)",
      date: "10/8",
    },
    { key: "Th", label: "목요일 (10/9)", short: "목", date: "10/9" },
    { key: "Fr", label: "금요일 (10/10)", short: "금", date: "10/10" },
    { key: "Sa", label: "토요일 (10/11)", short: "토", date: "10/11" },
  ];

  const handleAddIntake = (e) => {
    e.preventDefault();
    const drinkObj =
      DRINK_OPTIONS.find((d) => d.name === selectedDrink) || DRINK_OPTIONS[0];
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const newEntry = {
      id: Date.now(),
      name: drinkObj.name,
      count: Number(quantity),
      mg: drinkObj.mg * Number(quantity),
      time: timeStr,
    };
    setWeeklyIntake((prev) => ({
      ...prev,
      [selectedDay]: [...prev[selectedDay], newEntry],
    }));
  };

  const handleDeleteIntake = (dayKey, id) => {
    setWeeklyIntake((prev) => ({
      ...prev,
      [dayKey]: prev[dayKey].filter((item) => item.id !== id),
    }));
  };

  const chartPoints = dayList.map((d, idx) => {
    const items = weeklyIntake[d.key] || [];
    const totalMg = items.reduce((sum, i) => sum + i.mg, 0);
    const x = 44 + idx * 54;
    const clampedMg = Math.min(400, totalMg);
    const y = 140 - (clampedMg / 400) * 110;
    return { ...d, totalMg, x, y };
  });

  const polylineStr = chartPoints.map((p) => `${p.x},${p.y}`).join(" ");
  const activeRecords = weeklyIntake[selectedDay] || [];
  const selectedDayMg = activeRecords.reduce((sum, i) => sum + i.mg, 0);
  const weeklyTotalMg = chartPoints.reduce((sum, p) => sum + p.totalMg, 0);
  const safeLimit = 400;
  const safeRatio = Math.min(
    100,
    Math.round((selectedDayMg / safeLimit) * 100),
  );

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

        /* 메인·수면·학습 페이지와 100% 동일한 상단 GNB 헤더 */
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

        /* 메인·수면·학습 페이지와 100% 동일한 컨테이너 & 상단 타이틀/KPI 스트립 */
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

        /* 본문 2단 대시보드 */
        .dashboard-grid {
          display: grid;
          grid-template-columns: 380px minmax(0, 1fr);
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

        .web-select {
          width: 100%;
          height: 44px;
          padding: 0 12px;
          border-radius: 10px;
          border: 1px solid #cbd5e1;
          font-size: 13.5px;
          font-weight: 600;
          color: #0f172a;
          background: #ffffff;
          cursor: pointer;
        }
        .web-select:focus {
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

        .report-split {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 20px;
          align-items: start;
        }

        .chart-card-inner {
          border: 1px solid #f1f5f9;
          border-radius: 14px;
          padding: 14px;
          background: #fafcfb;
        }

        .safe-meter {
          background: #f8faf9;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 12px 14px;
          margin-bottom: 14px;
        }

        .meter-track {
          width: 100%;
          height: 7px;
          background: #e2e8f0;
          border-radius: 99px;
          overflow: hidden;
          margin-top: 7px;
        }

        .meter-fill {
          height: 100%;
          border-radius: 99px;
          transition: width 0.25s;
        }

        .intake-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .intake-row {
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 10px 12px;
          background: #ffffff;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .mg-pill {
          font-size: 12px;
          font-weight: 800;
          color: #be123c;
          background: #fff1f2;
          padding: 2px 8px;
          border-radius: 6px;
        }

        .row-del {
          border: none;
          background: transparent;
          color: #94a3b8;
          font-size: 12px;
          font-weight: 700;
          padding: 4px 7px;
          border-radius: 6px;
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

        .day-mg-card {
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 14px;
          background: #fafcfb;
          cursor: pointer;
          transition: all 0.15s;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .day-mg-card:hover {
          border-color: #cbd5e1;
          background: #ffffff;
        }
        .day-mg-card.selected {
          background: #f0fdf7;
          border-color: #4ecb96;
        }

        @media (max-width: 1024px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
          .report-split {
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

      {/* 메인·수면·학습 페이지와 100% 동일한 상단 GNB */}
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

      {/* 메인·수면·학습 페이지와 100% 동일한 상단 타이틀 & KPI 스트립 */}
      <div className="page-container">
        <div className="welcome-strip">
          <div>
            <h1 className="page-title">오늘의 음료 섭취를 기록해 보세요</h1>
            <p className="page-subtitle">
              일일 권고 섭취량(400mg) 기준으로 요일별 카페인 섭취량을 모니터링할
              수 있습니다.
            </p>
          </div>

          <div className="kpi-row">
            <div className="kpi-chip">
              <span>선택 요일</span>
              <strong>{selectedDayMg}mg</strong>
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
                <span>권고량 대비</span>
                <strong>{safeRatio}%</strong>
              </span>
              <span style={{ color: "#e2e8f0" }}>|</span>
              <span className="kpi-mood-item">
                <span>주간 누적</span>
                <strong>{weeklyTotalMg}mg</strong>
              </span>
            </div>
          </div>
        </div>

        {/* 본문 2단 대시보드 */}
        <div className="dashboard-grid">
          <section className="board-card">
            <div className="board-header">
              <h2 className="board-title">섭취 음료 추가</h2>
              <span className="board-badge">빠른 등록</span>
            </div>

            <form className="form-col" onSubmit={handleAddIntake}>
              <div>
                <label className="label-sm">기록할 요일</label>
                <select
                  className="web-select"
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(e.target.value)}
                >
                  {dayList.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label-sm">음료 선택</label>
                <select
                  className="web-select"
                  value={selectedDrink}
                  onChange={(e) => setSelectedDrink(e.target.value)}
                >
                  {DRINK_OPTIONS.map((d) => (
                    <option key={d.name} value={d.name}>
                      [{d.category}] {d.name} ({d.mg}mg)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label-sm">섭취 수량 (잔/캔)</label>
                <select
                  className="web-select"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n}잔 (캔)
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit" className="primary-action-btn">
                섭취 내역 추가하기
              </button>
            </form>
          </section>

          <section className="board-card">
            <div className="board-header">
              <h2 className="board-title">주간 카페인 추이 및 상세 로그</h2>
              <span className="board-badge">그래프 점을 클릭해 요일 변경</span>
            </div>

            <div className="report-split">
              <div className="chart-card-inner">
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: "#475569",
                    marginBottom: 8,
                  }}
                >
                  요일별 카페인 추이 (mg)
                </div>
                <svg
                  viewBox="0 0 420 175"
                  style={{ width: "100%", height: "auto" }}
                >
                  {[0, 100, 200, 300, 400].map((val) => {
                    const y = 140 - (val / 400) * 110;
                    return (
                      <g key={val}>
                        <line
                          x1="34"
                          y1={y}
                          x2="395"
                          y2={y}
                          stroke="#e2e8f0"
                          strokeWidth="1"
                          strokeDasharray={val === 400 ? "4 3" : "0"}
                        />
                        <text
                          x="16"
                          y={y + 4}
                          fontSize="10"
                          fill="#94a3b8"
                          textAnchor="middle"
                        >
                          {val}
                        </text>
                      </g>
                    );
                  })}

                  <polyline
                    fill="none"
                    stroke="#4ecb96"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylineStr}
                  />

                  {chartPoints.map((p) => (
                    <g
                      key={p.key}
                      style={{ cursor: "pointer" }}
                      onClick={() => setSelectedDay(p.key)}
                    >
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={p.key === selectedDay ? 6 : 4.5}
                        fill={p.key === selectedDay ? "#4ecb96" : "#ffffff"}
                        stroke="#4ecb96"
                        strokeWidth="2.5"
                      />
                      <text
                        x={p.x}
                        y="162"
                        fontSize="11"
                        fill={p.key === selectedDay ? "#059669" : "#64748b"}
                        textAnchor="middle"
                        fontWeight="700"
                      >
                        {p.short}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              <div>
                <div className="safe-meter">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12.5,
                      fontWeight: 700,
                    }}
                  >
                    <span>
                      {dayList.find((d) => d.key === selectedDay)?.short} 섭취량
                    </span>
                    <span
                      style={{
                        color: selectedDayMg > 300 ? "#e11d48" : "#059669",
                      }}
                    >
                      {selectedDayMg} / 400mg
                    </span>
                  </div>
                  <div className="meter-track">
                    <div
                      className="meter-fill"
                      style={{
                        width: `${safeRatio}%`,
                        backgroundColor:
                          selectedDayMg > 300 ? "#f43f5e" : "#4ecb96",
                      }}
                    />
                  </div>
                </div>

                {activeRecords.length === 0 ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "32px 0",
                      color: "#94a3b8",
                      fontSize: 13,
                    }}
                  >
                    해당 요일 섭취 기록이 없습니다.
                  </div>
                ) : (
                  <div className="intake-list">
                    {activeRecords.map((item) => (
                      <div key={item.id} className="intake-row">
                        <div>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: "#0f172a",
                            }}
                          >
                            {item.name} ×{item.count}
                          </div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                              marginTop: 4,
                            }}
                          >
                            <span className="mg-pill">{item.mg}mg</span>
                            <span style={{ fontSize: 11.5, color: "#94a3b8" }}>
                              {item.time}
                            </span>
                          </div>
                        </div>
                        <button
                          className="row-del"
                          onClick={() =>
                            handleDeleteIntake(selectedDay, item.id)
                          }
                        >
                          삭제
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* 하단 주간 요약 카드 */}
        <section className="board-card">
          <div className="board-header">
            <h2 className="board-title">주간 카페인 섭취 현황</h2>
            <span className="board-badge">
              카드를 클릭하면 해당 요일의 상세 내역을 볼 수 있습니다
            </span>
          </div>

          <div className="weekly-grid">
            {chartPoints.map((d) => (
              <div
                key={d.key}
                className={`day-mg-card ${selectedDay === d.key ? "selected" : ""}`}
                onClick={() => setSelectedDay(d.key)}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: "#64748b",
                  }}
                >
                  <span>{d.short}</span>
                  <span>{d.date}</span>
                </div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: d.totalMg > 0 ? "#0f172a" : "#94a3b8",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {d.totalMg > 0 ? `${d.totalMg}mg` : "0mg"}
                </div>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: d.totalMg > 300 ? "#e11d48" : "#059669",
                  }}
                >
                  {d.totalMg === 0
                    ? "섭취 없음"
                    : d.totalMg > 300
                      ? "주의 필요"
                      : "적정 수준"}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
