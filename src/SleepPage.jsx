import React, { useState } from "react";

export default function SleepPage({ onNavigate }) {
  const [bedTime, setBedTime] = useState("23:00");
  const [wakeTime, setWakeTime] = useState("07:00");
  const [quality, setQuality] = useState("normal");
  const [note, setNote] = useState("");

  const [records, setRecords] = useState([
    {
      id: 1,
      date: "10월 8일",
      bedTime: "23:00",
      wakeTime: "07:00",
      minutes: 480,
      duration: "8시간 0분",
      quality: "good",
      note: "중간에 깨지 않고 푹 잤다.",
    },
    {
      id: 2,
      date: "10월 7일",
      bedTime: "00:10",
      wakeTime: "07:30",
      minutes: 440,
      duration: "7시간 20분",
      quality: "normal",
      note: "자기 전에 스트레칭을 했더니 아침이 가벼웠다.",
    },
    {
      id: 3,
      date: "10월 6일",
      bedTime: "23:20",
      wakeTime: "06:50",
      minutes: 450,
      duration: "7시간 30분",
      quality: "good",
      note: "알람 울리기 전에 개운하게 눈이 떠짐.",
    },
  ]);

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

  const handleSave = (e) => {
    e.preventDefault();
    if (!bedTime || !wakeTime) return;
    const diffMins = getDiffMinutes(bedTime, wakeTime);
    const newItem = {
      id: Date.now(),
      date: "오늘",
      bedTime,
      wakeTime,
      minutes: diffMins,
      duration: formatMinutes(diffMins),
      quality,
      note: note.trim() || "오늘의 수면 기록",
    };
    setRecords([newItem, ...records]);
    setNote("");
  };

  const handleDelete = (id) => {
    setRecords(records.filter((item) => item.id !== id));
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

        /* 메인 페이지와 100% 동일한 상단 GNB 헤더 */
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

        /* 메인 페이지와 100% 동일한 컨테이너 및 상단 타이틀/KPI 스트립 */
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

        /* 본문 2단 카드 그리드 (1320px 폭 꽉 채움) */
        .sleep-content-grid {
          flex: 1;
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
          gap: 24px;
          align-items: stretch;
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
        }

        .board-badge {
          font-size: 12.5px;
          font-weight: 700;
          color: #059669;
          background: #ecfdf5;
          padding: 4px 11px;
          border-radius: 99px;
        }

        /* 좌측 수면 입력 폼 */
        .sleep-form {
          flex: 1;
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
        .primary-action-btn:hover {
          background: #3ab984;
        }

        /* 우측 수면 기록 내역 */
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
          .header-bar {
            padding: 0 16px;
          }
        }
      `}</style>

      {/* 메인 페이지와 100% 동일한 상단 GNB */}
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

      {/* 메인 페이지와 동일한 1320px 컨테이너 + 상단 타이틀/KPI 바 */}
      <div className="page-container">
        <div className="welcome-strip">
          <div>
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

        {/* 본문 2단 그리드 */}
        <div className="sleep-content-grid">
          {/* 좌측: 오늘의 수면 기록하기 */}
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

              <button type="submit" className="primary-action-btn">
                기록 저장하기
              </button>
            </form>
          </section>

          {/* 우측: 수면 기록 내역 */}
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
                  flex: 1,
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
                    <div key={item.id} className="record-item">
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
