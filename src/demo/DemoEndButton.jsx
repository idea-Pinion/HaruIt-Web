import React, { useEffect, useState } from "react";
import {
  DEMO_CHANGE_EVENT,
  cleanupDemoRecords,
  countCreated,
  isDemoMode,
} from "./demoMode";

// 시연 모드일 때만 헤더에 보이는 버튼.
// 누르면 시연 중 만든 기록만 지우고, 홈 화면을 새로 불러와 다음 방문자를 맞을 준비를 한다.
export default function DemoEndButton() {
  const [enabled] = useState(() => isDemoMode());
  const [count, setCount] = useState(() => countCreated());
  const [phase, setPhase] = useState("idle"); // idle | busy | done | error
  const [result, setResult] = useState(null);

  useEffect(() => {
    const sync = () => setCount(countCreated());
    window.addEventListener(DEMO_CHANGE_EVENT, sync);
    return () => window.removeEventListener(DEMO_CHANGE_EVENT, sync);
  }, []);

  if (!enabled) return null;

  const handleClick = async () => {
    if (phase === "busy") return;
    setPhase("busy");
    const res = await cleanupDemoRecords();
    setResult(res);
    if (res.failed > 0) {
      setPhase("error");
      return;
    }
    setPhase("done");
    // 정리 결과를 잠깐 보여 준 뒤 홈으로 새로 고침 (화면 상태까지 초기화)
    window.setTimeout(() => {
      window.location.assign("/?page=record");
    }, 900);
  };

  const label = {
    idle: count > 0 ? `시연 종료 · ${count}건 정리` : "시연 종료",
    busy: "정리 중…",
    done: `✓ ${result?.deleted ?? 0}건 정리 완료`,
    error: `${result?.failed ?? 0}건 실패 · 다시 시도`,
  }[phase];

  return (
    <>
      <style>{`
        .demo-end-btn {
          height: 38px;
          padding: 0 14px 0 12px;
          border-radius: 999px;
          border: 1px solid #fecaca;
          background: #fff5f5;
          color: #b91c1c;
          font-size: 13.5px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 8px;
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
        title="시연 중에 만든 기록만 지우고 홈으로 돌아갑니다"
      >
        <span className="demo-live-dot" aria-hidden="true" />
        {label}
      </button>
    </>
  );
}
