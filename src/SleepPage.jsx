import React, { useState, useEffect } from "react";
import Header from "./Header";
import {
  getSleepRecords,
  createSleepRecord,
  deleteSleepRecord,
} from "./api/sleep";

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

// Date → 서버가 받는 한국 시간 LocalDateTime 문자열 (오프셋 없음)
function toServerLocal(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

export default function SleepPage({ onNavigate }) {
  const [bedTime, setBedTime] = useState("23:00");
  const [wakeTime, setWakeTime] = useState("07:00");
  const [quality, setQuality] = useState("normal");
  const [note, setNote] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [records, setRecords] = useState([]);
  // 방금 저장한 기록을 잠깐 강조한다 (시연 때 "들어갔다"가 바로 보이게)
  const [highlightId, setHighlightId] = useState(null);

  useEffect(() => {
    if (highlightId == null) return undefined;
    const timer = window.setTimeout(() => setHighlightId(null), 2600);
    return () => window.clearTimeout(timer);
  }, [highlightId]);

  const getDiffMinutes = (start, end) => {
    if (!start || !end) return 0;
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    let diff = eh * 60 + em - (sh * 60 + sm);
    if (diff <= 0) diff += 24 * 60;
    return diff;
  };

  const formatMinutes = (mins) => {
    const hrs = Math.floor(mins / 60);
    const m = mins % 60;
    return `${hrs}시간 ${m}분`;
  };

  const formatTimeFromISO = (isoStr) => {
    if (!isoStr) return "00:00";
    // 서버는 한국 시간 그대로(오프셋 없는 LocalDateTime) 돌려주므로 로컬 시각으로 읽는다
    const dt = new Date(isoStr);
    return `${String(dt.getHours()).padStart(2, "0")}:${String(
      dt.getMinutes(),
    ).padStart(2, "0")}`;
  };

  const formatDateLabel = (dateStr) => {
    if (!dateStr) return "";
    const [, m, d] = dateStr.split("-");
    return `${Number(m)}월 ${Number(d)}일`;
  };

  // 서버에서 주간 수면 기록 불러오기
  const fetchRecords = async () => {
    try {
      const weekStart = getWeekStartDate();
      const data = await getSleepRecords(weekStart);

      const mapped = data.map((rec) => {
        const mins =
          rec.sleepMinutes ||
          getDiffMinutes(
            formatTimeFromISO(rec.bedTime),
            formatTimeFromISO(rec.wakeTime),
          );
        return {
          id: rec.recordId,
          date: formatDateLabel(rec.sleepDate),
          bedTime: formatTimeFromISO(rec.bedTime),
          wakeTime: formatTimeFromISO(rec.wakeTime),
          minutes: mins,
          duration: formatMinutes(mins),
          quality: "good", // 백엔드에 별도 필드가 없어 기본값 표시
          note: "수면 기록",
        };
      });

      setRecords(mapped);
    } catch (err) {
      console.error("수면 기록 불러오기 에러:", err);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  // 서버에 수면 기록 저장 (POST)
  const handleSave = async (e) => {
    e.preventDefault();
    if (!bedTime || !wakeTime) return;

    const [bh, bm] = bedTime.split(":").map(Number);
    const [wh, wm] = wakeTime.split(":").map(Number);

    // "가장 최근에 끝난 잠"으로 해석한다.
    // 기상 시각이 아직 오지 않았으면 어제 아침으로, 취침은 기상보다 앞선 가장 가까운 시각으로 잡는다.
    // (예: 오후에 23:00~07:00을 넣으면 어젯밤 23:00 ~ 오늘 07:00. 서버는 미래 기상을 거부한다)
    const now = new Date();
    const wakeDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      wh,
      wm,
      0,
      0,
    );
    if (wakeDate > now) wakeDate.setDate(wakeDate.getDate() - 1);

    const bedDate = new Date(
      wakeDate.getFullYear(),
      wakeDate.getMonth(),
      wakeDate.getDate(),
      bh,
      bm,
      0,
      0,
    );
    if (bedDate >= wakeDate) bedDate.setDate(bedDate.getDate() - 1);

    setIsLoading(true);
    try {
      const created = await createSleepRecord({
        // 서버 계약: 한국 시간 LocalDateTime (toISOString()은 UTC라 9시간 밀린다)
        bedTime: toServerLocal(bedDate),
        wakeTime: toServerLocal(wakeDate),
      });
      setNote("");
      await fetchRecords();
      setHighlightId(created?.recordId ?? null);
    } catch (err) {
      const code = err?.data?.code;
      const message =
        err?.status === 409 || code === "R004"
          ? "이미 겹치는 수면 기록이 있어요. 기존 기록을 지우거나 다른 시간대로 기록해 주세요."
          : code === "R002"
            ? "아직 오지 않은 시각은 기록할 수 없어요."
            : code === "R003"
              ? "수면 시간은 24시간 이내로 입력해 주세요."
              : "수면 기록 저장에 실패했어요. 잠시 후 다시 시도해 주세요.";
      alert(message);
      console.error("수면 저장 에러:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // 서버에서 수면 기록 삭제 (DELETE)
  const handleDelete = async (id) => {
    try {
      await deleteSleepRecord(id);
      setRecords((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      alert("수면 기록 삭제에 실패했어요.");
      console.error("수면 삭제 에러:", err);
    }
  };

  const avgMinutes =
    records.length > 0
      ? Math.round(
          records.reduce((acc, r) => acc + r.minutes, 0) / records.length,
        )
      : 0;
  const goodCount = records.filter((r) => r.quality === "good").length;
  const normalCount = records.filter((r) => r.quality === "normal").length;
  const badCount = records.filter((r) => r.quality === "bad").length;

  const qualityMeta = {
    good: { label: "좋음", color: "#4ecb96", bg: "#ecfdf5", text: "#047857" },
    normal: { label: "보통", color: "#eab308", bg: "#fefce8", text: "#a16207" },
    bad: { label: "나쁨", color: "#f43f5e", bg: "#fff1f2", text: "#be123c" },
  };

  return (
    <div className="app-root">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');

        html {
          overflow-y: scroll;
        }

        *, *::before, *::after {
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

        .sleep-content-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
          gap: 24px;
          align-items: start;
        }

        .board-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          padding: 26px 28px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03), 0 8px 24px rgba(15, 23, 42, 0.03);
          display: flex;
          flex-direction: column;
        }

        .board-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 16px;
          margin-bottom: 22px;
          border-bottom: 1px solid #f1f5f9;
        }

        .board-header-left {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .board-icon {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: #ecfdf5;
          color: #059669;
          display: flex;
          align-items: center;
          justify-content: center;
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

        .sleep-form {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 18px;
        }

        .form-fields {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .field-label {
          display: block;
          font-size: 13.5px;
          font-weight: 700;
          color: #334155;
          margin-bottom: 7px;
          text-align: left;
        }

        .time-input {
          width: 100%;
          height: 48px;
          padding: 0 16px;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          font-size: 15px;
          font-weight: 700;
          color: #0f172a;
        }
        .time-input:focus {
          outline: none;
          border-color: #4ecb96;
          box-shadow: 0 0 0 3px rgba(78, 203, 150, 0.15);
        }

        .quality-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
        }

        .quality-btn {
          height: 46px;
          border-radius: 12px;
          border: 1.5px solid #e2e8f0;
          background: #f8fafc;
          font-size: 14px;
          font-weight: 700;
          color: #475569;
          cursor: pointer;
          transition: all 0.15s;
        }
        .quality-btn:hover {
          border-color: #4ecb96;
          background: #f0fdf7;
        }
        .quality-btn.active {
          background: #4ecb96;
          border-color: #4ecb96;
          color: #ffffff;
        }

        .memo-input {
          width: 100%;
          height: 48px;
          padding: 0 16px;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          font-size: 14px;
          color: #0f172a;
        }
        .memo-input:focus {
          outline: none;
          border-color: #4ecb96;
          box-shadow: 0 0 0 3px rgba(78, 203, 150, 0.15);
        }

        .primary-action-btn {
          width: 100%;
          height: 48px;
          border-radius: 12px;
          border: none;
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

        .record-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .record-item {
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 15px 18px;
          background: #fafcfb;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          transition: all 0.15s;
        }
        .record-item:hover {
          border-color: #bbf7d0;
          background: #ffffff;
        }

        .record-top {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .mood-pill {
          padding: 3px 9px;
          border-radius: 99px;
          font-size: 12px;
          font-weight: 700;
        }

        .record-time {
          font-size: 15.5px;
          font-weight: 800;
          color: #0f172a;
          font-variant-numeric: tabular-nums;
        }

        .duration-tag {
          font-size: 12px;
          font-weight: 700;
          color: #059669;
          background: #ecfdf5;
          padding: 2px 8px;
          border-radius: 6px;
        }

        .record-date {
          font-size: 12px;
          color: #94a3b8;
          font-weight: 600;
        }

        .record-note {
          font-size: 13.5px;
          color: #475569;
          margin-top: 6px;
          text-align: left;
        }

        .delete-btn {
          border: none;
          background: transparent;
          color: #94a3b8;
          font-size: 12.5px;
          font-weight: 700;
          padding: 6px 10px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.15s;
          flex-shrink: 0;
        }
        .delete-btn:hover {
          color: #e11d48;
          background: #fff1f2;
        }

        @media (max-width: 1024px) {
          .sleep-content-grid {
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
          <div style={{ textAlign: "left" }}>
            <h1 className="page-title">오늘의 수면을 기록해 보세요</h1>
            <p className="page-subtitle">
              취침 및 기상 시간과 수면 만족도를 기록해 컨디션 패턴을 파악할 수
              있습니다.
            </p>
          </div>

          <div className="kpi-row">
            <div className="kpi-chip">
              <span>평균 수면</span>
              <strong>{formatMinutes(avgMinutes)}</strong>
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

        <div className="sleep-content-grid">
          <section className="board-card">
            <div className="board-header">
              <div className="board-header-left">
                <div className="board-icon">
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
                    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                  </svg>
                </div>
                <h2 className="board-title">오늘의 수면 기록하기</h2>
              </div>
              <span className="board-badge">
                {formatMinutes(getDiffMinutes(bedTime, wakeTime))}
              </span>
            </div>

            <form className="sleep-form" onSubmit={handleSave}>
              <div className="form-fields">
                <div>
                  <label className="field-label">취침 시간</label>
                  <input
                    type="time"
                    className="time-input"
                    value={bedTime}
                    onChange={(e) => setBedTime(e.target.value)}
                  />
                </div>

                <div>
                  <label className="field-label">기상 시간</label>
                  <input
                    type="time"
                    className="time-input"
                    value={wakeTime}
                    onChange={(e) => setWakeTime(e.target.value)}
                  />
                </div>

                <div>
                  <label className="field-label">수면 상태 만족도</label>
                  <div className="quality-grid">
                    {[
                      { id: "good", label: "좋음" },
                      { id: "normal", label: "보통" },
                      { id: "bad", label: "나쁨" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`quality-btn ${quality === opt.id ? "active" : ""}`}
                        onClick={() => setQuality(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="field-label">수면 한 줄 평</label>
                  <input
                    type="text"
                    className="memo-input"
                    placeholder="예: 깊게 잠들었다"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="primary-action-btn"
                disabled={isLoading}
              >
                {isLoading ? "저장 중..." : "기록 저장하기"}
              </button>
            </form>
          </section>

          <section className="board-card">
            <div className="board-header">
              <div className="board-header-left">
                <div className="board-icon">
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
                    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
                  </svg>
                </div>
                <h2 className="board-title">수면 기록 내역</h2>
              </div>
              <span className="board-badge">총 {records.length}건</span>
            </div>

            {records.length === 0 ? (
              <div
                style={{
                  padding: "48px 0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#94a3b8",
                  fontSize: 14,
                }}
              >
                아직 저장된 수면 기록이 없습니다.
              </div>
            ) : (
              <div className="record-list">
                {records.map((item) => {
                  const meta = qualityMeta[item.quality];
                  return (
                    <div
                      key={item.id}
                      className={`record-item ${item.id === highlightId ? "is-new" : ""}`}
                    >
                      <div>
                        <div className="record-top">
                          <span
                            className="mood-pill"
                            style={{
                              backgroundColor: meta.bg,
                              color: meta.text,
                            }}
                          >
                            {meta.label}
                          </span>
                          <span className="record-time">
                            {item.bedTime} ~ {item.wakeTime}
                          </span>
                          <span className="duration-tag">{item.duration}</span>
                          <span className="record-date">· {item.date}</span>
                        </div>
                        <p className="record-note">{item.note}</p>
                      </div>
                      <button
                        className="delete-btn"
                        onClick={() => handleDelete(item.id)}
                      >
                        삭제
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
