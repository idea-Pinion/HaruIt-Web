import React, { useState, useEffect, useRef } from "react";
import Header from "./Header";
import {
  getWeeklyReport,
  getWeeklyReportComment,
  getRangeReport,
} from "./api/report";
import { getRecentSleepDate } from "./api/sleep";
import { createTarget, getTargets } from "./api/target";
import { CheckIcon, PlusIcon } from "./icons";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// 날짜 객체를 YYYY-MM-DD로 변환
function formatLocalDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// 연/월/주차로 해당 주의 월요일(YYYY-MM-DD) 계산
function getWeekStartFromSelection(year, month, week) {
  const y = Number(year);
  const m = Number(month);
  const w = Number(week);
  // 해당 월의 1일 기준으로 (week - 1)주 이동한 날짜의 월요일 찾기
  const target = new Date(y, m - 1, 1 + (w - 1) * 7);
  const day = target.getDay(); // 0(일) ~ 6(토)
  const diffToMonday = day === 0 ? -6 : 1 - day;
  target.setDate(target.getDate() + diffToMonday);
  return formatLocalDate(target);
}

// 이번 주 월요일(YYYY-MM-DD) 계산
function getCurrentWeekStart() {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + diffToMonday,
  );
  return formatLocalDate(monday);
}

// 서버 summary.avgSleepMinutes는 "기록이 있는 날"의 평균이다 (7로 나누지 않는다)
// 수면 기록이 하나도 없으면 0시간이 아니라 "기록 없음"으로 보여 준다 (0시간 잔 것처럼 보이지 않게)
function formatSleepAvg(avgMinutes) {
  if (!avgMinutes) return "기록 없음";
  const mins = Math.round(avgMinutes);
  return `${Math.floor(mins / 60)}시간 ${mins % 60}분`;
}

// 학습은 기간 총합을 7일로 나눈 하루 평균
function formatStudyAvg(totalMinutes) {
  if (!totalMinutes) return "0.0시간";
  return `${(totalMinutes / 7 / 60).toFixed(1)}시간`;
}

function addDays(dateObj, days) {
  const d = new Date(dateObj);
  d.setDate(d.getDate() + days);
  return d;
}

const KO_WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

// 오늘이 속한 달의 몇 주차인지 (getWeekStartFromSelection과 같은 기준: 1일부터 7일 단위)
function getCurrentSelection() {
  const now = new Date();
  return {
    year: String(now.getFullYear()),
    month: String(now.getMonth() + 1),
    week: String(Math.min(5, Math.floor((now.getDate() - 1) / 7) + 1)),
  };
}

function SmoothAreaChart({
  title,
  badge,
  data,
  labels = DAYS,
  strokeColor = "#4ecb96",
  fillId,
  maxVal = 12,
  unit = "h",
  highlightIdx = [],
}) {
  // 직전 데이터와 비교해 값이 바뀐 점을 강조한다 (예: 방금 입력한 수면)
  // 같은 기간(라벨이 같을 때)에서만 비교한다. 기간을 바꾼 건 "값이 바뀐 것"이 아니다
  const prevRef = useRef({ period: null, data: null });
  const [changedIdx, setChangedIdx] = useState([]);
  const dataKey = (data || []).join(",");
  const periodKey = labels.join("|");

  useEffect(() => {
    const prev = prevRef.current;
    const samePeriod = prev.period === periodKey;
    const hadData = prev.data && prev.data.some((v) => v > 0);
    setChangedIdx(
      samePeriod && hadData
        ? (data || []).map((v, i) => (v !== prev.data[i] ? i : -1)).filter((i) => i >= 0)
        : [],
    );
    prevRef.current = { period: periodKey, data: data ? [...data] : null };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey, periodKey]);

  const width = 520;
  const height = 210;
  const padLeft = 36;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const safeData = data && data.length === 7 ? data : [0, 0, 0, 0, 0, 0, 0];
  const dynamicMax = Math.max(maxVal, ...safeData, 1);

  const points = safeData.map((val, idx) => {
    const x = padLeft + (idx / (safeData.length - 1)) * plotW;
    const y = padTop + plotH - (val / dynamicMax) * plotH;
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

  const ticks = [0, dynamicMax / 3, (dynamicMax * 2) / 3, dynamicMax].map((t) =>
    Math.round(t),
  );

  return (
    <section className="board-card">
      <div className="board-header">
        <h2 className="board-title">{title}</h2>
        <span className="board-badge">{badge}</span>
      </div>

      <div className="chart-box">
        <svg
          key={`${periodKey}#${dataKey}`}
          className="area-chart"
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: "100%", height: "auto", display: "block" }}
        >
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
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
                  x={padLeft - 10}
                  y={y + 4}
                  fontSize="11"
                  fill="#94a3b8"
                  textAnchor="end"
                >
                  {tick}
                  {unit}
                </text>
              </g>
            );
          })}

          <path className="chart-area" d={areaPath} fill={`url(#${fillId})`} />
          <path
            className="chart-line"
            d={linePath}
            pathLength="1"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {points.map((p, i) => (
            <g key={`${labels[i]}-${i}`}>
              {(changedIdx.includes(i) || highlightIdx.includes(i)) && (
                <>
                  <circle
                    className="chart-dot-ring"
                    cx={p.x}
                    cy={p.y}
                    r="5"
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="2"
                  />
                  <g className="chart-value-tag" style={{ "--i": i }}>
                    <rect
                      x={p.x - 24}
                      y={Math.max(2, p.y - 34)}
                      width="48"
                      height="22"
                      rx="11"
                      fill={strokeColor}
                    />
                    <text
                      x={p.x}
                      y={Math.max(2, p.y - 34) + 15}
                      fontSize="12"
                      fontWeight="700"
                      fill="#ffffff"
                      textAnchor="middle"
                    >
                      {p.val}
                      {unit}
                    </text>
                  </g>
                </>
              )}
              <circle
                className="chart-dot"
                style={{ "--i": i }}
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
                {labels[i]}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}

export default function WeeklyPage({ onNavigate }) {
  const initialSel = getCurrentSelection();
  const [year, setYear] = useState(initialSel.year);
  const [month, setMonth] = useState(initialSel.month);
  const [week, setWeek] = useState(initialSel.week);

  // recent: 오늘까지 최근 7일 (요일과 상관없이 7칸이 찬다, 시연 기본) / week: 월~일 주간
  const [mode, setMode] = useState("recent");
  const [isLoading, setIsLoading] = useState(false);
  const [label, setLabel] = useState("최근 7일");
  const [chartLabels, setChartLabels] = useState(DAYS);
  const [studyHours, setStudyHours] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [sleepHours, setSleepHours] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [avgStudy, setAvgStudy] = useState("0.0시간");
  const [avgSleep, setAvgSleep] = useState("-");
  const [aiTitle, setAiTitle] = useState("AI 분석 코멘트");
  // 방금 기록한 수면이 차트의 몇 번째 칸인지 (없으면 빈 배열)
  const [sleepHighlight, setSleepHighlight] = useState([]);
  const [aiComment, setAiComment] = useState(
    "주간 AI 분석 코멘트를 불러오는 중입니다...",
  );

  // 리포트 응답(days, summary)을 차트·KPI 상태로 옮긴다. dates: 차트 7칸에 대응하는 날짜
  const applyReport = (report, dates) => {
    const byDate = new Map(
      (Array.isArray(report?.days) ? report.days : []).map((d) => [d.date, d]),
    );
    const sStudy = dates.map((date) =>
      Number(((byDate.get(date)?.studyMinutes || 0) / 60).toFixed(1)),
    );
    const sSleep = dates.map((date) =>
      Number(((byDate.get(date)?.sleepMinutes || 0) / 60).toFixed(1)),
    );
    const totalStudy =
      report?.summary?.totalStudyMinutes ??
      dates.reduce((acc, date) => acc + (byDate.get(date)?.studyMinutes || 0), 0);

    const recentDate = getRecentSleepDate();
    const recentIdx = recentDate ? dates.indexOf(recentDate) : -1;
    setSleepHighlight(recentIdx >= 0 && sSleep[recentIdx] > 0 ? [recentIdx] : []);

    setStudyHours(sStudy);
    setSleepHours(sSleep);
    setAvgStudy(formatStudyAvg(totalStudy));
    setAvgSleep(formatSleepAvg(report?.summary?.avgSleepMinutes));
  };

  // 서버가 주간 지표로 고른 추천 목표 (없으면 null). 이미 있는 목표면 "추가됨"으로 보여 준다
  const [suggestedGoal, setSuggestedGoal] = useState(null);
  const [targetTitles, setTargetTitles] = useState([]);
  const [isAddingGoal, setIsAddingGoal] = useState(false);
  const [goalError, setGoalError] = useState("");

  useEffect(() => {
    getTargets()
      .then((list) => setTargetTitles((Array.isArray(list) ? list : []).map((t) => t.title)))
      .catch(() => {});
  }, []);

  const handleAddSuggestedGoal = async () => {
    if (!suggestedGoal || isAddingGoal) return;
    setIsAddingGoal(true);
    setGoalError("");
    try {
      const created = await createTarget(suggestedGoal);
      setTargetTitles((prev) => [...prev, created?.title ?? suggestedGoal]);
    } catch (err) {
      setGoalError(err.message || "목표를 추가하지 못했어요.");
    } finally {
      setIsAddingGoal(false);
    }
  };

  const applyComment = (commentRes, emptyText) => {
    setAiComment(commentRes?.comment ? commentRes.comment : emptyText);
    setSuggestedGoal(commentRes?.suggestedGoal || null);
  };

  // AI 코멘트는 처음 생성할 때 몇 초 걸리므로 차트와 따로 불러온다.
  // 주차를 빠르게 바꿀 때 늦게 도착한 이전 주 코멘트가 덮어쓰지 않도록 요청 번호로 거른다.
  const commentRequestRef = useRef(0);
  const loadComment = (weekStart, title, emptyText) => {
    const requestId = ++commentRequestRef.current;
    setAiTitle(title);
    setAiComment("AI가 기록을 분석하고 있어요...");
    setSuggestedGoal(null);
    setGoalError("");
    getWeeklyReportComment(weekStart)
      .catch(() => null)
      .then((commentRes) => {
        if (requestId !== commentRequestRef.current) return;
        applyComment(commentRes, emptyText);
      });
  };

  const fetchWeeklyData = async (weekStart) => {
    setIsLoading(true);
    try {
      loadComment(
        weekStart,
        "AI 분석 코멘트",
        "아직 해당 주차에 생성된 AI 분석 코멘트가 없습니다. 수면·공부·카페인 기록이 쌓이면 자동으로 분석해 드려요!",
      );
      const reportRes = await getWeeklyReport(weekStart);

      if (reportRes) {
        setLabel(`${reportRes.weekStart} ~ ${reportRes.weekEnd}`);
        const monday = new Date(`${reportRes.weekStart}T00:00:00`);
        const dates = DAYS.map((_, i) => formatLocalDate(addDays(monday, i)));
        setChartLabels(DAYS);
        applyReport(reportRes, dates);
      }
    } catch (err) {
      console.error("주간 리포트 조회 에러:", err);
      setAiComment("주간 리포트 데이터를 불러오지 못했어요.");
    } finally {
      setIsLoading(false);
    }
  };

  // 최근 7일 그래프 + 지난주 AI 코멘트 (지난주는 이미 끝난 주라 코멘트가 바뀌지 않고 캐시돼 빠르다)
  const fetchRecentData = async () => {
    setIsLoading(true);
    try {
      const today = new Date();
      const fromDate = addDays(today, -6);
      const dates = Array.from({ length: 7 }, (_, i) =>
        formatLocalDate(addDays(fromDate, i)),
      );
      const lastWeekStart = formatLocalDate(
        addDays(new Date(`${getCurrentWeekStart()}T00:00:00`), -7),
      );

      loadComment(
        lastWeekStart,
        "AI 분석 코멘트 · 지난주",
        "지난주 기록이 쌓이면 AI가 한 주를 분석해 드려요!",
      );
      const rangeRes = await getRangeReport(dates[0], dates[6]);

      setLabel(`최근 7일 (${dates[0].slice(5).replace("-", "/")} ~ ${dates[6].slice(5).replace("-", "/")})`);
      setChartLabels(
        dates.map((date, i) => {
          const d = new Date(`${date}T00:00:00`);
          return i === 6 ? "오늘" : `${d.getMonth() + 1}/${d.getDate()}(${KO_WEEKDAYS[d.getDay()]})`;
        }),
      );
      applyReport(rangeRes, dates);
    } catch (err) {
      console.error("최근 7일 리포트 조회 에러:", err);
      setAiComment("리포트 데이터를 불러오지 못했어요.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecentData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleModeChange = (nextMode) => {
    if (nextMode === mode || isLoading) return;
    setMode(nextMode);
    if (nextMode === "recent") fetchRecentData();
    else fetchWeeklyData(getWeekStartFromSelection(year, month, week));
  };

  const handleSearch = () => {
    setMode("week");
    fetchWeeklyData(getWeekStartFromSelection(year, month, week));
  };

  const yearOptions = [Number(initialSel.year), Number(initialSel.year) - 1];

  return (
    <div className="app-root">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');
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
        .mode-toggle {
          display: inline-flex; padding: 3px; border-radius: 10px; background: #ecfdf5; gap: 2px;
        }
        .mode-toggle-btn {
          height: 32px; padding: 0 12px; border: none; border-radius: 8px; background: transparent;
          color: #059669; font-size: 13px; font-weight: 700; cursor: pointer;
          transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
        }
        .mode-toggle-btn.active { background: #ffffff; color: #065f46; box-shadow: 0 1px 3px rgba(15,23,42,0.08); }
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
        .board-title { font-size: 17px; font-weight: 800; color: #0f172a; text-align: left; }
        .board-badge { font-size: 12.5px; font-weight: 700; color: #059669; background: #ecfdf5; padding: 4px 11px; border-radius: 99px; }
        .chart-box { background: #fafcfb; border: 1px solid #f1f5f9; border-radius: 14px; padding: 14px; }

        .ai-panel {
          background: #f0fdf7;
          border: 1px solid #bbf7d0;
          border-radius: 20px;
          padding: 24px 28px;
          text-align: left;
        }
        .ai-head { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
        .ai-icon {
          width: 34px; height: 34px; border-radius: 10px; background: #4ecb96; color: #ffffff;
          display: flex; align-items: center; justify-content: center;
        }
        .ai-title { font-size: 16.5px; font-weight: 800; color: #065f46; text-align: left; }
        .ai-body { font-size: 14.5px; color: #1e293b; line-height: 1.75; white-space: pre-line; text-align: left; }
        .goal-suggest {
          display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px;
          margin-top: 16px; padding: 12px 14px; border-radius: 14px;
          background: #ffffff; border: 1px solid #bbf7d0;
        }
        .goal-suggest-label { font-size: 12px; font-weight: 800; color: #059669; }
        .goal-suggest-title { font-size: 15px; font-weight: 800; color: #0f172a; flex: 1; min-width: 180px; text-align: left; }
        .goal-suggest-btn {
          height: 36px; padding: 0 14px; border-radius: 99px; border: none;
          background: #4ecb96; color: #ffffff; font-size: 13px; font-weight: 800; cursor: pointer;
          display: inline-flex; align-items: center; gap: 5px;
        }
        .goal-suggest-btn:hover:not(:disabled) { background: #3ab984; }
        .goal-suggest-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .goal-suggest-btn.done,
        .goal-suggest-btn.done:hover:not(:disabled) { background: #ecfdf5; color: #047857; border: 1px solid #bbf7d0; }
        .goal-suggest-btn.done:hover:not(:disabled) { background: #d1fae5; }
        .goal-suggest-error { width: 100%; font-size: 12.5px; color: #dc2626; text-align: left; }

        /* 좌우 여백은 헤더(.gnb-bar)와 같은 지점(1024px)에서 16px로 줄여 로고·MY와 본문 끝을 맞춘다 */
        @media (max-width: 1024px) {
          .page-container { padding-left: 16px; padding-right: 16px; }
        }

        @media (max-width: 960px) {
          .filter-toolbar, .charts-grid-2 { grid-template-columns: 1fr; }
          .page-container { padding: 20px 16px 40px; }
        }
      `}</style>

      <Header activeNav="report" onNavigate={onNavigate} />

      <div className="page-container">
        <div className="welcome-strip">
          <div style={{ textAlign: "left" }}>
            <h1 className="page-title">주간 컨디션 리포트를 확인해 보세요</h1>
            <p className="page-subtitle">
              주차별 학습 및 수면 컨디션 변화 추이와 AI 맞춤 분석 피드백을
              제공합니다.
            </p>
          </div>

          <div className="kpi-row">
            <div className="kpi-chip">
              <span>조회 기간</span>
              <strong>{label}</strong>
            </div>
            <div className="kpi-chip">
              <span>평균 학습</span>
              <strong>{avgStudy}</strong>
              <span style={{ color: "#e2e8f0" }}>|</span>
              <span>평균 수면</span>
              <strong>{avgSleep}</strong>
            </div>
          </div>
        </div>

        <div className="filter-toolbar">
          <div className="filter-box">
            <div className="mode-toggle" role="tablist" aria-label="보기 방식">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "recent"}
                className={`mode-toggle-btn ${mode === "recent" ? "active" : ""}`}
                onClick={() => handleModeChange("recent")}
              >
                최근 7일
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "week"}
                className={`mode-toggle-btn ${mode === "week" ? "active" : ""}`}
                onClick={() => handleModeChange("week")}
              >
                주간
              </button>
            </div>
            <select
              className="filter-select"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              {yearOptions.map((y) => (
                <option key={y} value={String(y)}>
                  {y}년
                </option>
              ))}
            </select>
            <select
              className="filter-select"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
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
              {[1, 2, 3, 4, 5].map((w) => (
                <option key={w} value={String(w)}>
                  {w}주차
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSearch}
              disabled={isLoading}
              style={{
                height: 38,
                padding: "0 16px",
                borderRadius: 9,
                border: "none",
                background: "#4ecb96",
                color: "#fff",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: isLoading ? "not-allowed" : "pointer",
                opacity: isLoading ? 0.6 : 1,
                marginLeft: "auto",
              }}
            >
              {isLoading ? "조회 중..." : "적용"}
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
            title="학습 시간 차트"
            badge={`하루 평균 ${avgStudy}`}
            data={studyHours}
            labels={chartLabels}
            strokeColor="#4ecb96"
            fillId="studyGrad"
            maxVal={9}
            unit="h"
          />
          <SmoothAreaChart
            title="수면 시간 차트"
            badge={avgSleep === "기록 없음" ? avgSleep : `평균 ${avgSleep}`}
            data={sleepHours}
            labels={chartLabels}
            highlightIdx={sleepHighlight}
            strokeColor="#2eb880"
            fillId="sleepGrad"
            maxVal={12}
            unit="h"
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
            <h3 className="ai-title">{aiTitle}</h3>
          </div>
          <p key={aiComment} className="ai-body">{aiComment}</p>

          {suggestedGoal && (
            <div className="goal-suggest">
              <span className="goal-suggest-label">이번 주 추천 목표</span>
              <strong className="goal-suggest-title">{suggestedGoal}</strong>
              {targetTitles.includes(suggestedGoal) ? (
                <button
                  type="button"
                  className="goal-suggest-btn done"
                  onClick={() => onNavigate && onNavigate("condition")}
                >
                  <CheckIcon size={14} strokeWidth={2.8} />
                  목표에 추가됨 · 목표에서 체크하기
                </button>
              ) : (
                <button
                  type="button"
                  className="goal-suggest-btn"
                  onClick={handleAddSuggestedGoal}
                  disabled={isAddingGoal}
                >
                  {isAddingGoal ? (
                    "추가 중..."
                  ) : (
                    <>
                      <PlusIcon size={14} strokeWidth={2.8} />
                      이번 주 목표로 추가
                    </>
                  )}
                </button>
              )}
              {goalError && <span className="goal-suggest-error">{goalError}</span>}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
