import React, { useState } from "react";
import { cleanupDemoRecords, isDemoMode } from "./demoMode";
import { logout } from "../api/auth";

// 시연 모드일 때만 헤더에 보이는 버튼.
// 누르면 시연 중 만든 기록만 지우고 로그아웃한 뒤 로그인 화면으로 보낸다.
// 다음 방문자는 로그인부터 다시 시연한다. (시연 모드 설정은 로그아웃해도 유지된다)
export default function DemoEndButton() {
  const [enabled] = useState(() => isDemoMode());
  const [phase, setPhase] = useState("idle"); // idle | busy | done | error

  if (!enabled) return null;

  const handleClick = async () => {
    if (phase === "busy") return;
    setPhase("busy");
    const res = await cleanupDemoRecords();
    if (res.failed > 0) {
      setPhase("error");
      return;
    }
    setPhase("done");
    try {
      await logout();
    } catch {
      // 서버 로그아웃이 실패해도 logout()이 로컬 로그인 정보는 지운다
    }
    // 새로 고침으로 화면 상태까지 초기화하고 로그인 화면에서 다시 시작
    window.setTimeout(() => {
      window.location.assign("/?page=login");
    }, 600);
  };

  const label = {
    idle: "시연 종료",
    busy: "정리 중…",
    done: "정리 완료",
    error: "다시 시도",
  }[phase];

  return (
    <>
      <style>{`
        .demo-end-btn {
          /* 헤더의 MY 버튼(.gnb-my-pill)과 같은 크기 */
          padding: 6px 14px;
          border-radius: 99px;
          border: 1px solid #fecaca;
          background: #fff5f5;
          color: #b91c1c;
          font-size: 13px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.15s ease, transform 0.1s ease, border-color 0.15s ease;
        }
        .demo-end-btn:hover { background: #fee2e2; }
        .demo-end-btn:active { transform: scale(0.97); }
        .demo-end-btn[data-phase="done"] { border-color: #bbf7d0; background: #ecfdf5; color: #047857; }
        .demo-end-btn[data-phase="busy"] { opacity: 0.7; cursor: progress; }
        .demo-live-dot {
          width: 8px; height: 8px; border-radius: 50%; background: #ef4444;
          animation: demo-live-pulse 1.6s ease-in-out infinite;
        }
        .demo-end-btn[data-phase="done"] .demo-live-dot { background: #10b981; animation: none; }
        @keyframes demo-live-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.45); }
          50% { box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); }
        }
        html[data-theme="dark"] .demo-end-btn { background: #2a1215; border-color: #7f1d1d; color: #fca5a5; }
        @media (prefers-reduced-motion: reduce) { .demo-live-dot { animation: none; } }
      `}</style>
      <button
        type="button"
        className="demo-end-btn"
        data-phase={phase}
        onClick={handleClick}
        disabled={phase === "busy" || phase === "done"}
        title="시연 중에 만든 기록만 지우고 로그아웃합니다"
      >
        <span className="demo-live-dot" aria-hidden="true" />
        {label}
      </button>
    </>
  );
}
