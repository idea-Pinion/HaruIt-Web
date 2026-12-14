import React, { useState } from "react";
import Header from "./Header";

const WEEKLY_DATASETS = {
  "2026-10-1": {
    label: "2026년 10월 1주차",
    study: [42, 50, 22, 60, 88, 62, 44],
    sleep: [45, 52, 24, 58, 86, 65, 48],
    avgStudy: "5.3시간",
    avgSleep: "7시간 35분",
    aiComment:
      "사용자 1님, 이번 주도 정말 수고 많으셨어요.\n수요일에 잠시 컨디션이 떨어졌지만 목요일과 금요일에 수면 리듬을 회복하면서 학습 집중도까지 크게 반등한 점이 인상적입니다.\n주말에도 지금처럼 일정한 기상 시간만 유지해 주시면 다음 주도 안정적인 페이스를 이어갈 수 있어요!",
  },
  "2026-9-4": {
    label: "2026년 9월 4주차",
    study: [55, 62, 58, 70, 74, 48, 40],
    sleep: [60, 68, 64, 72, 70, 80, 75],
    avgStudy: "5.8시간",
    avgSleep: "7시간 50분",
    aiComment:
      "사용자 1님, 9월 마지막 주는 주중 내내 기복 없이 꾸준한 학습과 수면 밸런스를 유지하셨습니다.\n특히 주중 평균 수면 시간이 7시간 50분으로 안정적이어서 학습 효율이 높게 유지되었습니다. 스스로의 템포를 믿고 다음 주 목표도 차근차근 채워가 보세요!",
  },
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function SmoothAreaChart({
  title,
  badge,
  data,
  strokeColor = "#4ecb96",
  fillId,
}) {
  const width = 520;
  const height = 210;
  const padLeft = 36;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = data.map((val, idx) => {
    const x = padLeft + (idx / (data.length - 1)) * plotW;
    const y = padTop + plotH - (val / 90) * plotH;
    return { x, y, val };
  });

  const buildSmoothPath = (pts) => {
    if (pts.length === 0) return "";
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const linePath = buildSmoothPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padTop + plotH} L ${points[0].x} ${padTop + plotH} Z`;

  return (
    <section className="board-card">
      <div className="board-header">
        <h2 className="board-title">{title}</h2>
        <span className="board-badge">{badge}</span>
      </div>

      <div className="chart-box">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: "100%", height: "auto", display: "block" }}
        >
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 30, 60, 90].map((tick) => {
            const y = padTop + plotH - (tick / 90) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  fontSize="11"
                  fill="#94a3b8"
                  textAnchor="end"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill={`url(#${fillId})`} />
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {points.map((p, i) => (
            <g key={DAYS[i]}>
              <circle
                cx={p.x}
                cy={p.y}
                r="4"
                fill="#ffffff"
                stroke={strokeColor}
                strokeWidth="2.5"
              />
              <text
                x={p.x}
                y={height - 8}
                fontSize="11.5"
                fontWeight="600"
                fill="#64748b"
                textAnchor="middle"
              >
                {DAYS[i]}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}

export default function WeeklyPage({ onNavigate }) {
  const [year, setYear] = useState("2026");
  const [month, setMonth] = useState("10");
  const [week, setWeek] = useState("1");
  const [activeKey, setActiveKey] = useState("2026-10-1");

  const currentData =
    WEEKLY_DATASETS[activeKey] || WEEKLY_DATASETS["2026-10-1"];

  const handleSearch = () => {
    const key = `${year}-${month}-${week}`;
    if (WEEKLY_DATASETS[key]) {
      setActiveKey(key);
    } else {
      setActiveKey("2026-9-4");
    }
  };

  return (
    <div className="app-root">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif; }
        html, body, #root { width: 100%; min-height: 100vh; background-color: #f8faf9; color: #0f172a; -webkit-font-smoothing: antialiased; }
        .app-root { width: 100%; min-height: 100vh; display: flex; flex-direction: column; }

        .page-container { width: 100%; max-width: 1320px; margin: 0 auto; padding: 28px 32px 52px; flex: 1; display: flex; flex-direction: column; }
        .welcome-strip { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 16px; margin-bottom: 24px; }
        .page-title { font-size: 24px; font-weight: 800; color: #0f172a; letter-spacing: -0.5px; }
        .page-subtitle { font-size: 14px; color: #64748b; margin-top: 4px; }
        .kpi-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
        .kpi-chip {
          background: #ffffff; border: 1px solid #e2e8f0; padding: 8px 14px; border-radius: 12px;
          display: flex; align-items: center; gap: 12px; font-size: 13px; color: #475569;
        }
        .kpi-chip strong { color: #0f172a; font-weight: 700; }

        .filter-toolbar {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-bottom: 24px;
        }
        .filter-box {
          background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px 20px;
          display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
        }
        .filter-label {
          background: #ecfdf5; color: #059669; font-size: 13px; font-weight: 700;
          padding: 6px 12px; border-radius: 9px;
        }
        .filter-select {
          height: 38px; padding: 0 12px; border-radius: 9px; border: 1px solid #cbd5e1;
          font-size: 13.5px; font-weight: 600; color: #0f172a; background: #ffffff; cursor: pointer;
        }
        .past-lookup-btn {
          width: 100%; height: 100%; min-height: 52px; border-radius: 16px;
          border: 1px solid #bbf7d0; background: #f0fdf7; color: #065f46;
          font-size: 15px; font-weight: 700; cursor: pointer;
          display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.15s;
        }
        .past-lookup-btn:hover { background: #dcfce7; }

        .charts-grid-2 {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 24px;
          margin-bottom: 24px;
        }
        .board-card {
          background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 24px 26px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03), 0 8px 24px rgba(15,23,42,0.03);
        }
        .board-header {
          display: flex; align-items: center; justify-content: space-between;
          padding-bottom: 14px; margin-bottom: 18px; border-bottom: 1px solid #f1f5f9;
        }
        .board-title { font-size: 17px; font-weight: 800; color: #0f172a; }
        .board-badge { font-size: 12.5px; font-weight: 700; color: #059669; background: #ecfdf5; padding: 4px 11px; border-radius: 99px; }
        .chart-box { background: #fafcfb; border: 1px solid #f1f5f9; border-radius: 14px; padding: 14px; }

        .ai-panel {
          background: #f0fdf7;
          border: 1px solid #bbf7d0;
          border-radius: 20px;
          padding: 24px 28px;
        }
        .ai-head { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
        .ai-icon {
          width: 34px; height: 34px; border-radius: 10px; background: #4ecb96; color: #ffffff;
          display: flex; align-items: center; justify-content: center;
        }
        .ai-title { font-size: 16.5px; font-weight: 800; color: #065f46; }
        .ai-body { font-size: 14.5px; color: #1e293b; line-height: 1.75; white-space: pre-line; }

        @media (max-width: 960px) {
          .filter-toolbar, .charts-grid-2 { grid-template-columns: 1fr; }
          .page-container { padding: 20px 16px 40px; }
        }
      `}</style>

      <Header activeNav="report" onNavigate={onNavigate} />

      <div className="page-container">
        <div className="welcome-strip">
          <div>
            <h1 className="page-title">주간 컨디션 리포트를 확인해 보세요</h1>
            <p className="page-subtitle">
              주차별 학습 및 수면 컨디션 변화 추이와 AI 맞춤 분석 피드백을
              제공합니다.
            </p>
          </div>

          <div className="kpi-row">
            <div className="kpi-chip">
              <span>조회 주차</span>
              <strong>{currentData.label}</strong>
            </div>
            <div className="kpi-chip">
              <span>평균 학습</span>
              <strong>{currentData.avgStudy}</strong>
              <span style={{ color: "#e2e8f0" }}>|</span>
              <span>평균 수면</span>
              <strong>{currentData.avgSleep}</strong>
            </div>
          </div>
        </div>

        <div className="filter-toolbar">
          <div className="filter-box">
            <span className="filter-label">기간 선택</span>
            <select
              className="filter-select"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              <option value="2026">2026년</option>
              <option value="2025">2025년</option>
            </select>
            <select
              className="filter-select"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            >
              {[7, 8, 9, 10, 11, 12].map((m) => (
                <option key={m} value={String(m)}>
                  {m}월
                </option>
              ))}
            </select>
            <select
              className="filter-select"
              value={week}
              onChange={(e) => setWeek(e.target.value)}
            >
              {[1, 2, 3, 4].map((w) => (
                <option key={w} value={String(w)}>
                  {w}주차
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSearch}
              style={{
                height: 38,
                padding: "0 16px",
                borderRadius: 9,
                border: "none",
                background: "#4ecb96",
                color: "#fff",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: "pointer",
                marginLeft: "auto",
              }}
            >
              적용
            </button>
          </div>

          <button
            type="button"
            className="past-lookup-btn"
            onClick={() => onNavigate && onNavigate("last")}
          >
            <span>과거 기록 상세 조회</span>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </button>
        </div>

        <div className="charts-grid-2">
          <SmoothAreaChart
            title="학습 컨디션 차트"
            badge={`주간 평균 ${currentData.avgStudy}`}
            data={currentData.study}
            strokeColor="#4ecb96"
            fillId="studyGrad"
          />
          <SmoothAreaChart
            title="수면 컨디션 차트"
            badge={`주간 평균 ${currentData.avgSleep}`}
            data={currentData.sleep}
            strokeColor="#2eb880"
            fillId="sleepGrad"
          />
        </div>

        <section className="ai-panel">
          <div className="ai-head">
            <div className="ai-icon">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 8V4H8" />
                <rect width="16" height="12" x="4" y="8" rx="2" />
                <path d="M2 14h2M20 14h2M15 13v2M9 13v2" />
              </svg>
            </div>
            <h3 className="ai-title">AI 분석 코멘트</h3>
          </div>
          <p className="ai-body">{currentData.aiComment}</p>
        </section>
      </div>
    </div>
  );
}
