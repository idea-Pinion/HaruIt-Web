import React, { useState } from "react";
import Header from "./Header";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function MiniAreaChart({ title, data, fillId }) {
  const width = 460;
  const height = 175;
  const padLeft = 34;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = data.map((val, idx) => {
    const x = padLeft + (idx / (data.length - 1)) * plotW;
    const y = padTop + plotH - (val / 90) * plotH;
    return { x, y };
  });

  let linePath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const cx = (points[i].x + points[i + 1].x) / 2;
    linePath += ` C ${cx} ${points[i].y}, ${cx} ${points[i + 1].y}, ${points[i + 1].x} ${points[i + 1].y}`;
  }
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padTop + plotH} L ${points[0].x} ${padTop + plotH} Z`;

  return (
    <div className="board-card" style={{ padding: "20px 24px" }}>
      <div
        className="board-header"
        style={{ marginBottom: 14, paddingBottom: 12 }}
      >
        <h3 className="board-title" style={{ fontSize: 16 }}>
          {title}
        </h3>
        <span className="board-badge">주간 추이</span>
      </div>
      <div
        style={{
          background: "#fafcfb",
          border: "1px solid #f1f5f9",
          borderRadius: 12,
          padding: "10px 12px",
        }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: "100%", height: "auto", display: "block" }}
        >
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4ecb96" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#4ecb96" stopOpacity="0.02" />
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
                  x={padLeft - 8}
                  y={y + 4}
                  fontSize="10.5"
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
            stroke="#4ecb96"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {points.map((p, i) => (
            <text
              key={DAYS[i]}
              x={p.x}
              y={height - 6}
              fontSize="11"
              fontWeight="600"
              fill="#64748b"
              textAnchor="middle"
            >
              {DAYS[i]}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}

export default function LastPage({ onNavigate }) {
  const [year, setYear] = useState("2026");
  const [month, setMonth] = useState("10");
  const [week, setWeek] = useState("1");

  const studySeries = [42, 50, 22, 60, 88, 62, 44];
  const sleepSeries = [45, 52, 24, 58, 86, 65, 48];

  const weeklyHighlights = [
    {
      day: "월요일",
      sleep: "7시간 30분",
      study: "5시간 30분",
      note: "알고리즘 풀이 및 리액트 컴포넌트 설계 완료",
    },
    {
      day: "수요일",
      sleep: "6시간 10분",
      study: "3시간 00분",
      note: "수면 부족으로 집중력 저하, 일찍 취침함",
    },
    {
      day: "금요일",
      sleep: "8시간 15분",
      study: "7시간 20분",
      note: "주간 최고 컨디션 달성! 프로젝트 핵심 뷰 완성",
    },
  ];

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
          display: flex; align-items: center; gap: 10px; font-size: 13px; color: #475569;
        }
        .kpi-select {
          border: 1px solid #cbd5e1; border-radius: 7px; padding: 3px 8px; font-size: 13px; font-weight: 700; color: #0f172a; background: #f8fafc;
        }

        .last-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
          gap: 24px;
          align-items: stretch;
        }

        .left-charts-stack {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .board-card {
          background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 24px 26px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03), 0 8px 24px rgba(15,23,42,0.03);
          display: flex; flex-direction: column;
        }
        .board-header {
          display: flex; align-items: center; justify-content: space-between;
          padding-bottom: 14px; margin-bottom: 18px; border-bottom: 1px solid #f1f5f9;
        }
        .board-title { font-size: 17px; font-weight: 800; color: #0f172a; }
        .board-badge { font-size: 12.5px; font-weight: 700; color: #059669; background: #ecfdf5; padding: 4px 11px; border-radius: 99px; }

        .summary-metrics-3 {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px;
        }
        .metric-tile {
          background: #f8faf9; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px;
        }
        .metric-k { font-size: 12px; font-weight: 600; color: #64748b; }
        .metric-v { font-size: 18px; font-weight: 800; color: #059669; margin-top: 4px; }

        .highlight-list { display: flex; flex-direction: column; gap: 12px; flex: 1; }
        .highlight-item {
          border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; background: #fafcfb;
        }
        .hl-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
        .hl-day { font-size: 14px; font-weight: 800; color: #0f172a; }
        .hl-tags { display: flex; gap: 6px; font-size: 12px; font-weight: 700; }
        .hl-note { font-size: 13.5px; color: #475569; line-height: 1.45; }

        @media (max-width: 960px) {
          .last-grid { grid-template-columns: 1fr; }
          .page-container { padding: 20px 16px 40px; }
        }
      `}</style>

      <Header activeNav="report" onNavigate={onNavigate} />

      <div className="page-container">
        <div className="welcome-strip">
          <div>
            <h1 className="page-title">과거 주차 기록 상세 아카이브</h1>
            <p className="page-subtitle">
              선택한 주차의 학습·수면 컨디션 그래프와 일자별 주요 회고 카드를
              한눈에 확인합니다.
            </p>
          </div>

          <div className="kpi-row">
            <div className="kpi-chip">
              <select
                className="kpi-select"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                <option value="2026">2026</option>
                <option value="2025">2025</option>
              </select>
              <span>년</span>
              <select
                className="kpi-select"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              >
                {[8, 9, 10, 11, 12].map((m) => (
                  <option key={m} value={String(m)}>
                    {m}
                  </option>
                ))}
              </select>
              <span>월</span>
              <select
                className="kpi-select"
                value={week}
                onChange={(e) => setWeek(e.target.value)}
              >
                {[1, 2, 3, 4].map((w) => (
                  <option key={w} value={String(w)}>
                    {w}
                  </option>
                ))}
              </select>
              <span>주차</span>
            </div>
          </div>
        </div>

        <div className="last-grid">
          <div className="left-charts-stack">
            <MiniAreaChart
              title="학습 컨디션 차트"
              data={studySeries}
              fillId="lastStudyGrad"
            />
            <MiniAreaChart
              title="수면 컨디션 차트"
              data={sleepSeries}
              fillId="lastSleepGrad"
            />
          </div>

          <section className="board-card">
            <div className="board-header">
              <h2 className="board-title">
                {year}년 {month}월 {week}주차 종합 리포트 카드
              </h2>
              <span className="board-badge">목표 달성률 86%</span>
            </div>

            <div className="summary-metrics-3">
              <div className="metric-tile">
                <div className="metric-k">누적 학습 시간</div>
                <div className="metric-v">37시간 10분</div>
              </div>
              <div className="metric-tile">
                <div className="metric-k">평균 수면 시간</div>
                <div className="metric-v">7시간 35분</div>
              </div>
              <div className="metric-tile">
                <div className="metric-k">개운한 날</div>
                <div className="metric-v">5일 / 7일</div>
              </div>
            </div>

            <div
              style={{
                fontSize: 13.5,
                fontWeight: 700,
                color: "#334155",
                marginBottom: 12,
              }}
            >
              요일별 하이라이트 & 한 줄 평
            </div>

            <div className="highlight-list">
              {weeklyHighlights.map((item) => (
                <div key={item.day} className="highlight-item">
                  <div className="hl-top">
                    <span className="hl-day">{item.day}</span>
                    <div className="hl-tags">
                      <span
                        style={{
                          background: "#ecfdf5",
                          color: "#059669",
                          padding: "2px 8px",
                          borderRadius: 6,
                        }}
                      >
                        수면 {item.sleep}
                      </span>
                      <span
                        style={{
                          background: "#f0f9ff",
                          color: "#0369a1",
                          padding: "2px 8px",
                          borderRadius: 6,
                        }}
                      >
                        학습 {item.study}
                      </span>
                    </div>
                  </div>
                  <p className="hl-note">{item.note}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
