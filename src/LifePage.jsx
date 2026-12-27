import React, { useState, useEffect } from "react";
import Header from "./Header";
import {
  getCaffeineRecords,
  createCaffeineRecord,
  deleteCaffeineRecord,
  getCaffeineItems,
  getCaffeineForecast,
} from "./api/caffeine";
import { demoDeleteBlockedMessage } from "./demo/demoMode";

// 청소년 하루 카페인 권고량 (서버 CaffeineLimit.TEEN_DAILY_LIMIT_MG와 같은 값). 서버 응답이 있으면 그 값을 쓴다
const TEEN_DAILY_LIMIT_MG = 125;
// 잠들 때 이보다 적게 남아 있어야 잠에 영향이 적다 (서버 CaffeineForecastService.SLEEP_SAFE_MG와 같은 값)
const SLEEP_SAFE_MG = 50;
// 목표 취침 시각 기준 카페인 마감 (주간 AI 분석과 같은 기준)
const CUTOFF_HOURS_BEFORE_BED = 6;

function toHHMM(localDateTime) {
  if (!localDateTime) return "";
  const t = String(localDateTime).split("T")[1] || "";
  return t.slice(0, 5);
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
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, "0");
  const d = String(monday.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function LifePage({ onNavigate }) {
  const dayKeys = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
  const getTodayKey = () => {
    const day = new Date().getDay(); // 0(일) ~ 6(토)
    return day === 0 ? "Su" : dayKeys[day - 1];
  };
  const todayKey = getTodayKey();

  const [selectedDay, setSelectedDay] = useState(todayKey);
  const [drinkOptions, setDrinkOptions] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [forecast, setForecast] = useState(null);
  const [forecastError, setForecastError] = useState(false);
  const [recordsVersion, setRecordsVersion] = useState(0);

  const [weeklyIntake, setWeeklyIntake] = useState({
    Mo: [],
    Tu: [],
    We: [],
    Th: [],
    Fr: [],
    Sa: [],
    Su: [],
  });

  // 이번 주 월요일 ~ 일요일 날짜 리스트 생성
  const dayList = dayKeys.map((key, idx) => {
    const now = new Date();
    const day = now.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const dateObj = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + diffToMonday + idx,
    );
    const shortNames = ["월", "화", "수", "목", "금", "토", "일"];
    const fullNames = [
      "월요일",
      "화요일",
      "수요일",
      "목요일",
      "금요일",
      "토요일",
      "일요일",
    ];
    const dateStr = `${dateObj.getMonth() + 1}/${dateObj.getDate()}`;
    const isToday = key === todayKey;

    return {
      key,
      label: `${fullNames[idx]} (${dateStr}${isToday ? " · 오늘" : ""})`,
      short: isToday ? `${shortNames[idx]} (오늘)` : shortNames[idx],
      date: dateStr,
      isoDate: `${dateObj.getFullYear()}-${String(
        dateObj.getMonth() + 1,
      ).padStart(2, "0")}-${String(dateObj.getDate()).padStart(2, "0")}`,
    };
  });

  // 서버에서 음료 목록 불러오기
  const fetchItems = async () => {
    try {
      const items = await getCaffeineItems();
      setDrinkOptions(items);
      if (items.length > 0) {
        setSelectedItemId(String(items[0].itemId));
      }
    } catch (err) {
      console.error("음료 목록 불러오기 에러:", err);
    }
  };

  // 서버에서 주간 카페인 기록 불러오기
  const fetchRecords = async () => {
    try {
      const weekStart = getWeekStartDate();
      const records = await getCaffeineRecords(weekStart);

      const grouped = {
        Mo: [],
        Tu: [],
        We: [],
        Th: [],
        Fr: [],
        Sa: [],
        Su: [],
      };
      records.forEach((rec) => {
        const dt = new Date(rec.intakeAt);
        const jsDay = dt.getDay();
        const key = jsDay === 0 ? "Su" : dayKeys[jsDay - 1];
        const timeStr = `${String(dt.getHours()).padStart(2, "0")}:${String(
          dt.getMinutes(),
        ).padStart(2, "0")}`;

        grouped[key].push({
          id: rec.recordId,
          name: rec.itemName,
          count: 1,
          mg: rec.caffeineMg,
          time: timeStr,
        });
      });

      setWeeklyIntake(grouped);
      setRecordsVersion((v) => v + 1);
    } catch (err) {
      console.error("카페인 기록 불러오기 에러:", err);
    }
  };

  useEffect(() => {
    fetchItems();
    fetchRecords();
  }, []);

  // 음료를 고르거나 기록이 바뀌면 잠들 시각 잔류량을 다시 예측
  useEffect(() => {
    if (!selectedItemId) return;
    let cancelled = false;
    getCaffeineForecast(selectedItemId)
      .then((data) => {
        if (cancelled) return;
        setForecast(data);
        setForecastError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setForecast(null);
        setForecastError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedItemId, recordsVersion]);

  // 카페인 기록 추가 (서버 POST 요청)
  const handleAddIntake = async (e) => {
    e.preventDefault();
    if (!selectedItemId) {
      alert("음료를 선택해 주세요.");
      return;
    }

    const targetDay = dayList.find((d) => d.key === selectedDay);
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes(),
    ).padStart(2, "0")}:00`;
    // 서버 계약: 한국 시간 LocalDateTime (오프셋 없음). Z를 붙이면 UTC로 오해될 수 있다
    const intakeAt = `${targetDay.isoDate}T${timeStr}`;

    setIsLoading(true);
    try {
      const count = Number(quantity);
      for (let i = 0; i < count; i++) {
        await createCaffeineRecord({
          itemId: Number(selectedItemId),
          intakeAt,
        });
      }
      await fetchRecords();
    } catch (err) {
      alert("카페인 기록 추가에 실패했어요. 콘솔 에러를 확인해 주세요.");
      console.error("카페인 추가 에러:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // 카페인 기록 삭제 (서버 DELETE 요청)
  const handleDeleteIntake = async (dayKey, id) => {
    // 시연 중 원래 기록이면 확인 창 없이 바로 안내한다
    const blocked = demoDeleteBlockedMessage("caffeine", id);
    if (blocked) {
      alert(blocked);
      return;
    }
    if (!window.confirm("이 카페인 기록을 삭제할까요?")) return;
    try {
      await deleteCaffeineRecord(id);
      setWeeklyIntake((prev) => ({
        ...prev,
        [dayKey]: prev[dayKey].filter((item) => item.id !== id),
      }));
    } catch (err) {
      alert(err?.message || "삭제에 실패했어요.");
      console.error("카페인 삭제 에러:", err);
    }
  };

  const safeLimit = forecast?.dailyLimitMg ?? TEEN_DAILY_LIMIT_MG;

  const dayTotals = dayList.map((d) =>
    (weeklyIntake[d.key] || []).reduce((sum, i) => sum + i.mg, 0),
  );
  // 축 최댓값: 권고량이 늘 보이도록 최소 200, 많이 마신 날이 있으면 100 단위로 늘림
  const chartMax = Math.max(200, Math.ceil(Math.max(...dayTotals, safeLimit) / 100) * 100);
  const chartTicks = Array.from({ length: chartMax / 100 + 1 }, (_, i) => i * 100);
  const yOf = (mg) => 140 - (Math.min(chartMax, mg) / chartMax) * 110;

  const chartPoints = dayList.map((d, idx) => {
    const totalMg = dayTotals[idx];
    const x = 44 + idx * 54;
    const y = yOf(totalMg);
    return { ...d, totalMg, x, y };
  });

  const polylineStr = chartPoints.map((p) => `${p.x},${p.y}`).join(" ");
  const activeRecords = weeklyIntake[selectedDay] || [];
  const selectedDayMg = activeRecords.reduce((sum, i) => sum + i.mg, 0);
  const weeklyTotalMg = chartPoints.reduce((sum, p) => sum + p.totalMg, 0);
  const isOverLimit = selectedDayMg > safeLimit;
  const safeRatio = Math.min(
    100,
    Math.round((selectedDayMg / safeLimit) * 100),
  );

  const selectedItem = drinkOptions.find(
    (d) => String(d.itemId) === String(selectedItemId),
  );
  const qty = Number(quantity) || 1;
  const fc = forecast
    ? (() => {
        const perDrinkAtBed =
          forecast.residualAtBedtimeIfDrinkMg - forecast.residualAtBedtimeMg;
        const atBedIfDrink = forecast.residualAtBedtimeMg + perDrinkAtBed * qty;
        const todayTotal =
          forecast.todayTotalIfDrinkMg + (selectedItem?.caffeineMg ?? 0) * (qty - 1);
        const bedTime = toHHMM(forecast.bedTime);
        const inSleepTime = forecast.bedTime === forecast.at;
        const [bh, bm] = bedTime.split(":").map(Number);
        const cutoffMin = (((bh * 60 + bm - CUTOFF_HOURS_BEFORE_BED * 60) % 1440) + 1440) % 1440;
        const cutoff = `${String(Math.floor(cutoffMin / 60)).padStart(2, "0")}:${String(cutoffMin % 60).padStart(2, "0")}`;
        return {
          now: forecast.residualAtBedtimeMg,
          atBedIfDrink,
          sleepSafe: atBedIfDrink < SLEEP_SAFE_MG,
          todayTotal,
          overLimit: todayTotal > safeLimit,
          bedTime,
          cutoff,
          inSleepTime,
        };
      })()
    : null;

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

        .web-select {
          width: 100%;
          height: 46px;
          padding: 0 12px;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          font-size: 14px;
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
          text-align: left;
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
          text-align: left;
        }
        .day-mg-card:hover {
          border-color: #cbd5e1;
          background: #ffffff;
        }
        .day-mg-card.selected {
          background: #f0fdf7;
          border-color: #4ecb96;
        }

        .forecast-card {
          border-radius: 14px;
          padding: 14px 16px;
          background: #f0fdf7;
          border: 1px solid #d1fae5;
          text-align: left;
          display: flex;
          flex-direction: column;
          gap: 8px;
          transition: background-color 0.2s ease, border-color 0.2s ease;
        }
        .forecast-card.warn {
          background: #fff1f2;
          border-color: #fecdd3;
        }
        .forecast-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12.5px;
          font-weight: 700;
          color: #475569;
        }
        .forecast-badge {
          white-space: nowrap;
          flex: none;
          font-size: 11.5px;
          font-weight: 700;
          padding: 3px 9px;
          border-radius: 99px;
          background: #d1fae5;
          color: #065f46;
        }
        .forecast-card.warn .forecast-badge {
          background: #fecdd3;
          color: #be123c;
        }
        .forecast-main {
          font-size: 14px;
          font-weight: 600;
          color: #1e293b;
          line-height: 1.5;
        }
        .forecast-main strong {
          font-size: 20px;
          font-weight: 800;
          color: #0f172a;
          font-variant-numeric: tabular-nums;
        }
        .forecast-sub {
          font-size: 12px;
          color: #64748b;
          line-height: 1.5;
        }
        .forecast-sub b { color: #be123c; }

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
        }
      `}</style>

      <Header activeNav="record" onNavigate={onNavigate} />

      <div className="page-container">
        <div className="welcome-strip">
          <div style={{ textAlign: "left" }}>
            <h1 className="page-title">오늘의 음료 섭취를 기록해 보세요</h1>
            <p className="page-subtitle">
              청소년 하루 권고량({safeLimit}mg) 기준으로 요일별 카페인 섭취량과
              잠들 때 남는 카페인을 확인할 수 있습니다.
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
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  disabled={drinkOptions.length === 0}
                >
                  {drinkOptions.length === 0 ? (
                    <option value="">음료 목록 불러오는 중...</option>
                  ) : (
                    drinkOptions.map((d) => (
                      <option key={d.itemId} value={d.itemId}>
                        {d.name} ({d.caffeineMg}mg)
                      </option>
                    ))
                  )}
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

              {fc ? (
                <div
                  className={`forecast-card ${!fc.sleepSafe || fc.overLimit ? "warn" : ""}`}
                  aria-live="polite"
                >
                  <div className="forecast-head">
                    <span>
                      {fc.inSleepTime ? "지금은 목표 수면 시간" : "잠들 때 남는 카페인"}
                    </span>
                    <span className="forecast-badge">
                      {fc.sleepSafe ? "잠에 영향 적음" : "수면 방해 주의"}
                    </span>
                  </div>
                  <div className="forecast-main">
                    지금 마시면 {fc.inSleepTime ? "지금" : fc.bedTime}에{" "}
                    <strong>{fc.atBedIfDrink}mg</strong>이 몸에 남아요
                  </div>
                  <div className="forecast-sub">
                    안 마시면 {fc.now}mg · {SLEEP_SAFE_MG}mg 미만이면 잠에 영향이 적어요
                    <br />
                    {!fc.inSleepTime && <>오늘 마감 {fc.cutoff} · </>}
                    마시면 오늘 {fc.todayTotal}/{safeLimit}mg
                    {fc.overLimit && <b> · 권고량 초과</b>}
                  </div>
                </div>
              ) : (
                forecastError && (
                  <div className="forecast-sub" style={{ textAlign: "left" }}>
                    잔류량 예측을 불러오지 못했어요.
                  </div>
                )
              )}

              <button
                type="submit"
                className="primary-action-btn"
                disabled={isLoading || drinkOptions.length === 0}
              >
                {isLoading ? "저장 중..." : "섭취 내역 추가하기"}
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
                    textAlign: "left",
                  }}
                >
                  요일별 카페인 추이 (mg)
                </div>
                <svg
                  viewBox="0 0 420 175"
                  style={{ width: "100%", height: "auto" }}
                >
                  {chartTicks.map((val) => {
                    const y = yOf(val);
                    return (
                      <g key={val}>
                        <line
                          x1="34"
                          y1={y}
                          x2="395"
                          y2={y}
                          stroke="#e2e8f0"
                          strokeWidth="1"
                          strokeDasharray="0"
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

                  <line
                    x1="34"
                    y1={yOf(safeLimit)}
                    x2="395"
                    y2={yOf(safeLimit)}
                    stroke="#f43f5e"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                  <text
                    x="395"
                    y={yOf(safeLimit) - 4}
                    fontSize="9.5"
                    fill="#e11d48"
                    textAnchor="end"
                    fontWeight="700"
                  >
                    권고 {safeLimit}mg
                  </text>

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
                        color: isOverLimit ? "#e11d48" : "#059669",
                      }}
                    >
                      {selectedDayMg} / {safeLimit}mg
                    </span>
                  </div>
                  <div className="meter-track">
                    <div
                      className="meter-fill"
                      style={{
                        width: `${safeRatio}%`,
                        backgroundColor:
                          isOverLimit ? "#f43f5e" : "#4ecb96",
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
                    color: d.totalMg > safeLimit ? "#e11d48" : "#059669",
                  }}
                >
                  {d.totalMg === 0
                    ? "섭취 없음"
                    : d.totalMg > safeLimit
                      ? "권고량 초과"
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
