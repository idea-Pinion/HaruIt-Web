import React, { useState, useEffect } from "react";
import Header from "./Header";
import { getRangeReport } from "./api/report";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const KO_DAYS = [
  "일요일",
  "월요일",
  "화요일",
  "수요일",
  "목요일",
  "금요일",
  "토요일",
];

function formatLocalDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getWeekRangeFromSelection(year, month, week) {
  const y = Number(year);
  const m = Number(month);
  const w = Number(week);
  const target = new Date(y, m - 1, 1 + (w - 1) * 7);
  const day = target.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(target);
  monday.setDate(target.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    from: formatLocalDate(monday),
    to: formatLocalDate(sunday),
  };
}

function formatMinutesToHM(mins) {
  const total = Math.max(0, Math.round(mins || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h}시간 ${m}분`;
}

function MiniAreaChart({ title, data, fillId, maxVal = 12 }) {
  const width = 460;
  const height = 175;
  const padLeft = 34;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const safeData = data && data.length === 7 ? data : [0, 0, 0, 0, 0, 0, 0];
  const dynamicMax = Math.max(maxVal, ...safeData, 1);

  const points = safeData.map((val, idx) => {
    const x = padLeft + (idx / (safeData.length - 1)) * plotW;
    const y = padTop + plotH - (val / dynamicMax) * plotH;
    return { x, y };
  });

  let linePath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const cx = (points[i].x + points[i + 1].x) / 2;
    linePath += ` C ${cx} ${points[i].y}, ${cx} ${points[i + 1].y}, ${points[i + 1].x} ${points[i + 1].y}`;
  }
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padTop + plotH} L ${points[0].x} ${padTop + plotH} Z`;

  const ticks = [0, dynamicMax / 3, (dynamicMax * 2) / 3, dynamicMax].map((t) =>
    Math.round(t),
  );

  return (
    <div className="board-card">
      <div
        className="board-header"
        style={{ marginBottom: 14, paddingBottom: 12 }}
      >
        <h3 className="board-title">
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
          {ticks.map((tick, idx) => {
            const y = padTop + plotH - (tick / dynamicMax) * plotH;
            return (
              <g key={`${tick}-${idx}`}>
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
                  {tick}h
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
  const [month, setMonth] = useState("12");
  const [week, setWeek] = useState("4");

  const [isLoading, setIsLoading] = useState(false);
  const [studySeries, setStudySeries] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [sleepSeries, setSleepSeries] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [totalStudyText, setTotalStudyText] = useState("0시간 0분");
  const [avgSleepText, setAvgSleepText] = useState("-");
  const [recordDaysCount, setRecordDaysCount] = useState(0);
  const [targetRate, setTargetRate] = useState(0);
  const [weeklyHighlights, setWeeklyHighlights] = useState([]);

  useEffect(() => {
    const fetchArchive = async () => {
      setIsLoading(true);
      try {
        const { from, to } = getWeekRangeFromSelection(year, month, week);
        const res = await getRangeReport(from, to);

        const daysArr = Array.isArray(res?.days) ? res.days : [];
        const sStudy = Array(7).fill(0);
        const sSleep = Array(7).fill(0);

        let sumStudyMins = 0;
        let sumSleepMins = 0;
        let sleepDays = 0;
        let recordedCount = 0;
        const highlights = [];

        daysArr.forEach((d, idx) => {
          const st = d.studyMinutes || 0;
          const sl = d.sleepMinutes || 0;
          const caf = d.caffeineMg || 0;
          const cond = d.condition;

          if (idx < 7) {
            sStudy[idx] = Number((st / 60).toFixed(1));
            sSleep[idx] = Number((sl / 60).toFixed(1));
          }

          sumStudyMins += st;
          sumSleepMins += sl;
          if (sl > 0) sleepDays += 1;

          const hasRecord = st > 0 || sl > 0 || caf > 0 || cond != null;
          if (hasRecord) {
            recordedCount += 1;
            const dateObj = new Date(d.date);
            const dayName = Number.isNaN(dateObj.getTime())
              ? d.date
              : `${KO_DAYS[dateObj.getDay()]} (${d.date.slice(5)})`;

            let noteParts = [];
            if (caf > 0) noteParts.push(`카페인 ${caf}mg 섭취`);
            if (cond != null) noteParts.push(`컨디션 ${cond}점`);
            if (noteParts.length === 0)
              noteParts.push("학습 및 수면 기록 완료");

            highlights.push({
              day: dayName,
              sleep: formatMinutesToHM(sl),
              study: formatMinutesToHM(st),
              note: noteParts.join(" · "),
            });
          }
        });

        setStudySeries(sStudy);
        setSleepSeries(sSleep);
        setTotalStudyText(
          formatMinutesToHM(res?.summary?.studyMinutes || sumStudyMins),
        );
        // 평균 수면은 주간 리포트와 같이 "수면 기록이 있는 날"의 평균이다 (7로 나누지 않는다)
        const serverAvgSleep = res?.summary?.avgSleepMinutes;
        const avgSleep =
          typeof serverAvgSleep === "number"
            ? serverAvgSleep
            : sleepDays > 0
              ? sumSleepMins / sleepDays
              : null;
        setAvgSleepText(avgSleep ? formatMinutesToHM(avgSleep) : "기록 없음");
        setRecordDaysCount(recordedCount);

        const checked = res?.summary?.checkedTargets || 0;
        const total = res?.summary?.totalTargets || 0;
        if (total > 0) {
          setTargetRate(Math.round((checked / total) * 100));
        } else {
          setTargetRate(Math.round((recordedCount / 7) * 100));
        }

        setWeeklyHighlights(highlights);
      } catch (err) {
        console.error("과거 기록 조회 에러:", err);
        setWeeklyHighlights([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchArchive();
  }, [year, month, week]);

  return (
    <div className="app-root">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');
        html { overflow-y: scroll; }
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif; }
        html, body, #root { width: 100%; min-height: 100vh; background-color: #f8faf9; color: #0f172a; -webkit-font-smoothing: antialiased; }
        .app-root { width: 100%; min-height: 100vh; display: flex; flex-direction: column; }

        .page-container { width: 100%; max-width: 1480px; margin: 0 auto; padding: 28px 32px 52px; flex: 1; display: flex; flex-direction: column; }
        .welcome-strip { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 16px; margin-bottom: 24px; text-align: left; }
        .page-title { font-size: 24px; font-weight: 800; color: #0f172a; letter-spacing: -0.5px; text-align: left; margin: 0; }
        .page-subtitle { font-size: 14px; color: #64748b; margin-top: 6px; text-align: left; }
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
          align-items: start;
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
        .board-title { font-size: 17px; font-weight: 800; color: #0f172a; text-align: left; }
        .board-badge { font-size: 12.5px; font-weight: 700; color: #059669; background: #ecfdf5; padding: 4px 11px; border-radius: 99px; }

        .summary-metrics-3 {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px;
        }
        .metric-tile {
          background: #f8faf9; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px; text-align: left;
        }
        .metric-k { font-size: 12px; font-weight: 600; color: #64748b; }
        .metric-v { font-size: 18px; font-weight: 800; color: #059669; margin-top: 4px; }

        .highlight-list { display: flex; flex-direction: column; gap: 12px; flex: 1; }
        .highlight-item {
          border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; background: #fafcfb; text-align: left;
        }
        .hl-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
        .hl-day { font-size: 14px; font-weight: 800; color: #0f172a; }
        .hl-tags { display: flex; gap: 6px; font-size: 12px; font-weight: 700; }
        .hl-note { font-size: 13.5px; color: #475569; line-height: 1.45; text-align: left; }

        /* 좌우 여백은 헤더(.gnb-bar)와 같은 지점(1024px)에서 16px로 줄여 로고·MY와 본문 끝을 맞춘다 */
        @media (max-width: 1024px) {
          .page-container { padding-left: 16px; padding-right: 16px; }
        }

        @media (max-width: 960px) {
          .last-grid { grid-template-columns: 1fr; }
          .page-container { padding: 20px 16px 40px; }
        }
      `}</style>

      <Header activeNav="report" onNavigate={onNavigate} />

      <div className="page-container">
        <div className="welcome-strip">
          <div style={{ textAlign: "left" }}>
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
                {[1, 2, 3, 4, 5].map((w) => (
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
              title="학습 시간 차트"
              data={studySeries}
              fillId="lastStudyGrad"
              maxVal={9}
            />
            <MiniAreaChart
              title="수면 시간 차트"
              data={sleepSeries}
              fillId="lastSleepGrad"
              maxVal={12}
            />
          </div>

          <section className="board-card">
            <div className="board-header">
              <h2 className="board-title">
                {year}년 {month}월 {week}주차 종합 리포트 카드
              </h2>
              <span className="board-badge">
                {isLoading ? "조회 중..." : `기록률 ${targetRate}%`}
              </span>
            </div>

            <div className="summary-metrics-3">
              <div className="metric-tile">
                <div className="metric-k">누적 학습 시간</div>
                <div className="metric-v">{totalStudyText}</div>
              </div>
              <div className="metric-tile">
                <div className="metric-k">평균 수면 시간</div>
                <div className="metric-v">{avgSleepText}</div>
              </div>
              <div className="metric-tile">
                <div className="metric-k">기록된 날</div>
                <div className="metric-v">{recordDaysCount}일 / 7일</div>
              </div>
            </div>

            <div
              style={{
                fontSize: 13.5,
                fontWeight: 700,
                color: "#334155",
                marginBottom: 12,
                textAlign: "left",
              }}
            >
              요일별 하이라이트 & 한 줄 평
            </div>

            <div className="highlight-list">
              {weeklyHighlights.length === 0 ? (
                <div className="highlight-item">
                  <p className="hl-note">
                    {isLoading
                      ? "해당 주차 기록을 불러오는 중입니다..."
                      : "선택한 주차에 저장된 기록이 없습니다."}
                  </p>
                </div>
              ) : (
                weeklyHighlights.map((item) => (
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
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
