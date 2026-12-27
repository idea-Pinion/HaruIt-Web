import React, { useState, useRef, useEffect } from "react";
import DemoEndButton from "./demo/DemoEndButton";

const DROPDOWN_MENUS = {
  record: {
    title: "기록",
    items: [
      { label: "수면 기록", sub: "Sleep Log", target: "sleep" },
      { label: "학습 기록", sub: "Study Log", target: "study" },
      {
        label: "생활 습관 기록",
        sub: "Habit Log",
        target: "life",
      },
    ],
  },
  report: {
    title: "리포트",
    items: [
      { label: "주간 리포트", sub: "Weekly Report", target: "weekly" },
      { label: "과거 기록 조회 리포트", sub: "History Report", target: "last" },
    ],
  },
};

export default function Header({ activeNav = "record", onNavigate }) {
  const [openMenu, setOpenMenu] = useState(null); // 'record' | 'report' | null
  const navRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSelectItem = (target) => {
    setOpenMenu(null);
    if (onNavigate) onNavigate(target);
  };

  return (
    <header className="gnb-bar">
      <style>{`
        .gnb-bar {
          width: 100%;
          height: 68px;
          background: #ffffff;
          border-bottom: 1px solid #e5ece8;
          position: sticky;
          top: 0;
          z-index: 50;
          display: flex;
          justify-content: center;
          padding: 0 32px;
          transition: background-color 0.2s ease, border-color 0.2s ease;
        }

        html[data-theme="dark"] .gnb-bar {
          background: #0f172a;
          border-bottom-color: #1e293b;
        }

        /* 본문(.page-container: 최대 1480px, 좌우 32px)과 같은 폭 → 로고는 제목, MY는 본문 오른쪽 끝과 맞춰진다 */
        .gnb-inner {
          width: 100%;
          max-width: 1416px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .gnb-logo-group {
          display: inline-flex;
          align-items: center;
          gap: 11px;
          border: none;
          background: transparent;
          padding: 0;
          cursor: pointer;
        }

        .gnb-logo-text {
          font-size: 22px;
          font-weight: 800;
          color: #4ecb96;
          letter-spacing: -0.5px;
        }

        .gnb-nav-links {
          display: flex;
          align-items: center;
          gap: 8px;
          height: 100%;
        }

        .gnb-menu-wrapper {
          position: relative;
          height: 100%;
          display: flex;
          align-items: center;
        }

        .gnb-nav-btn {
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
          gap: 5px;
          transition: color 0.15s;
        }

        .gnb-nav-btn:hover {
          color: #0f172a;
        }

        html[data-theme="dark"] .gnb-nav-btn {
          color: #94a3b8;
        }

        html[data-theme="dark"] .gnb-nav-btn:hover {
          color: #f8fafc;
        }

        .gnb-nav-btn.active {
          color: #2eb880;
          font-weight: 700;
        }

        html[data-theme="dark"] .gnb-nav-btn.active {
          color: #4ecb96;
        }

        .gnb-nav-btn.active::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 16px;
          right: 16px;
          height: 2.5px;
          background: #4ecb96;
          border-radius: 2px 2px 0 0;
        }

        .gnb-dropdown-card {
          position: absolute;
          top: calc(100% + 8px);
          left: 50%;
          transform: translateX(-50%);
          width: 248px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 20px 22px 18px;
          box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.04);
          z-index: 100;
          text-align: left;
          animation: dropdownFadeIn 0.14s ease-out;
        }

        html[data-theme="dark"] .gnb-dropdown-card {
          background: #131c31;
          border-color: #1e293b;
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
        }

        @keyframes dropdownFadeIn {
          from {
            opacity: 0;
            transform: translate(-50%, -6px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }

        .dropdown-header-title {
          font-size: 15px;
          font-weight: 800;
          color: #0f172a;
          padding-bottom: 13px;
          margin-bottom: 10px;
          border-bottom: 1px solid #e5e7eb;
        }

        html[data-theme="dark"] .dropdown-header-title {
          color: #f1f5f9;
          border-bottom-color: #1e293b;
        }

        .dropdown-item-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
          padding-bottom: 10px;
          border-bottom: 1px solid #e5e7eb;
        }

        html[data-theme="dark"] .dropdown-item-list {
          border-bottom-color: #1e293b;
        }

        .dropdown-item-btn {
          width: 100%;
          border: none;
          background: transparent;
          padding: 9px 10px;
          margin: 0 -10px;
          border-radius: 10px;
          text-align: left;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          gap: 3px;
          transition: background 0.14s;
        }

        .dropdown-item-btn:hover {
          background: #f0fdf7;
        }

        html[data-theme="dark"] .dropdown-item-btn:hover {
          background: rgba(78, 203, 150, 0.12);
        }

        .dropdown-item-ko {
          font-size: 15px;
          font-weight: 600;
          color: #1e293b;
          line-height: 1.3;
        }

        html[data-theme="dark"] .dropdown-item-ko {
          color: #e2e8f0;
        }

        .dropdown-item-btn:hover .dropdown-item-ko {
          color: #059669;
          font-weight: 700;
        }

        html[data-theme="dark"] .dropdown-item-btn:hover .dropdown-item-ko {
          color: #4ecb96;
        }

        .dropdown-item-en {
          font-size: 12.5px;
          font-weight: 500;
          color: #94a3b8;
          line-height: 1.3;
        }

        .gnb-my-pill {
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

        .gnb-my-pill:hover {
          background: #dcfce7;
        }

        .gnb-my-pill.active {
          background: #bbf7d0;
          border-color: #4ecb96;
        }

        html[data-theme="dark"] .gnb-my-pill {
          background: rgba(78, 203, 150, 0.14);
          border-color: rgba(78, 203, 150, 0.35);
          color: #6ee7b7;
        }

        html[data-theme="dark"] .gnb-my-pill:hover {
          background: rgba(78, 203, 150, 0.24);
        }

        html[data-theme="dark"] .gnb-my-pill.active {
          background: rgba(78, 203, 150, 0.3);
          border-color: #4ecb96;
          color: #ecfdf5;
        }

        @media (max-width: 1024px) {
          .gnb-bar {
            padding: 0 16px;
          }
        }

        /* 휴대폰: 로고와 메뉴 글자가 세로로 쪼개지지 않게 한 줄로 유지하고 간격을 줄인다 */
        .gnb-logo-group { flex-shrink: 0; }
        .gnb-logo-text,
        .gnb-nav-btn { white-space: nowrap; }
        @media (max-width: 640px) {
          .gnb-logo-group { gap: 8px; }
          .gnb-logo-text { font-size: 19px; }
          .gnb-nav-links { gap: 0; }
          .gnb-nav-btn { padding: 0 10px; font-size: 14px; }
        }
        @media (max-width: 360px) {
          .gnb-logo-text { display: none; }
        }
      `}</style>

      <div className="gnb-inner">
        <button
          type="button"
          className="gnb-logo-group"
          onClick={() => handleSelectItem("main")}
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
          <span className="gnb-logo-text">하루잇</span>
        </button>

        <nav className="gnb-nav-links" ref={navRef}>
          <div className="gnb-menu-wrapper">
            <button
              type="button"
              className={`gnb-nav-btn ${activeNav === "record" ? "active" : ""}`}
              aria-expanded={openMenu === "record"}
              onClick={() =>
                setOpenMenu(openMenu === "record" ? null : "record")
              }
            >
              <span>기록</span>
            </button>

            {openMenu === "record" && (
              <div className="gnb-dropdown-card">
                <div className="dropdown-header-title">
                  {DROPDOWN_MENUS.record.title}
                </div>
                <div className="dropdown-item-list">
                  {DROPDOWN_MENUS.record.items.map((item) => (
                    <button
                      key={item.target}
                      type="button"
                      className="dropdown-item-btn"
                      onClick={() => handleSelectItem(item.target)}
                    >
                      <span className="dropdown-item-ko">{item.label}</span>
                      <span className="dropdown-item-en">{item.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="gnb-menu-wrapper">
            <button
              type="button"
              className={`gnb-nav-btn ${activeNav === "report" ? "active" : ""}`}
              aria-expanded={openMenu === "report"}
              onClick={() =>
                setOpenMenu(openMenu === "report" ? null : "report")
              }
            >
              <span>리포트</span>
            </button>

            {openMenu === "report" && (
              <div className="gnb-dropdown-card">
                <div className="dropdown-header-title">
                  {DROPDOWN_MENUS.report.title}
                </div>
                <div className="dropdown-item-list">
                  {DROPDOWN_MENUS.report.items.map((item) => (
                    <button
                      key={item.target}
                      type="button"
                      className="dropdown-item-btn"
                      onClick={() => handleSelectItem(item.target)}
                    >
                      <span className="dropdown-item-ko">{item.label}</span>
                      <span className="dropdown-item-en">{item.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="gnb-menu-wrapper">
            <button
              type="button"
              className={`gnb-nav-btn ${activeNav === "goal" ? "active" : ""}`}
              onClick={() => handleSelectItem("condition")}
            >
              <span>목표</span>
            </button>
          </div>
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <DemoEndButton />
          <button
            type="button"
            className={`gnb-my-pill ${activeNav === "my" ? "active" : ""}`}
            onClick={() => handleSelectItem("my")}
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
  );
}
