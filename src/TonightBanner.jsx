import React, { useCallback, useEffect, useState } from "react";
import { getSleepPlan } from "./api/plan";
import { MoonIcon } from "./icons";

// 메인 화면 KPI 줄 맨 앞의 "오늘 밤" 칩.
// 서버의 수면 계획(/plan/sleep)으로 카페인 마감까지 남은 시간과
// 목표 취침 시각에 몸에 남아 있을 카페인 예측량을 보여 준다.

function toDate(localDateTime) {
  // 서버는 오프셋 없는 한국 시각("2026-12-26T19:00:00")을 보내므로 브라우저 현지 시각으로 해석한다
  return localDateTime ? new Date(localDateTime) : null;
}

function Remaining({ ms }) {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return (
    <>
      {hours > 0 && (
        <>
          <strong>{hours}</strong>시간{" "}
        </>
      )}
      <strong>{minutes}</strong>분
    </>
  );
}

export default function TonightBanner({ onNavigate }) {
  const [plan, setPlan] = useState(null);
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(() => {
    getSleepPlan()
      .then(setPlan)
      .catch(() => setPlan(null)); // 실패하면 칩을 숨긴다 (메인 화면은 그대로 동작)
  }, []);

  useEffect(() => {
    load();
    // 다른 화면에서 카페인을 기록하고 돌아왔을 때 예측을 다시 받는다
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!plan) return null;

  const cutoff = toDate(plan.caffeineCutoffAt);
  const bed = toDate(plan.bedTime);
  if (!cutoff || !bed) return null;

  const residual = plan.caffeineAtBedtimeMg ?? 0;
  const safe = plan.caffeineSafe;

  let status;
  if (now < cutoff) {
    status = (
      <>
        카페인 마감 <Remaining ms={cutoff - now} /> 남음
      </>
    );
  } else if (now < bed) {
    status = <>카페인 마감 지남</>;
  } else {
    status = <>목표 취침 시각 지남</>;
  }

  const content = (
    <>
      <span className="tb-icon"><MoonIcon size={14} fill="currentColor" /></span>
      <span>{status}</span>
      <span className="tb-divider" aria-hidden="true" />
      <span>
        잠들 때 <strong>{residual}</strong>mg
      </span>
      <span className="tb-badge">{safe ? "OK" : "주의"}</span>
    </>
  );

  return (
    <>
      <style>{`
        .tonight-chip {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          /* 옆 KPI 칩(.kpi-chip)과 크기를 맞춘다: 높이는 줄 높이에 맞춰 늘린다 */
          align-self: stretch;
          padding: 8px 10px 8px 14px;
          border-radius: 12px;
          border: 1px solid #bbf7d0;
          background: #f0fdf4;
          font-size: 13px;
          line-height: 1.4;
          color: #166534;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .tonight-chip.is-warn {
          border-color: #fde68a;
          background: #fffbeb;
          color: #92400e;
        }
        .tonight-chip strong {
          font-weight: 800;
          color: inherit;
        }
        button.tonight-chip { cursor: pointer; font-family: inherit; }
        button.tonight-chip:hover { filter: brightness(0.98); }
        /* 달은 칩 상태(초록/노랑)와 상관없이 달빛 노란색 */
        .tb-icon { display: inline-flex; color: #f59e0b; }
        .tb-divider {
          width: 1px;
          height: 12px;
          background: currentColor;
          opacity: 0.25;
        }
        .tb-badge {
          font-size: 12px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 6px;
          background: #dcfce7;
          color: #15803d;
        }
        .is-warn .tb-badge {
          background: #fef3c7;
          color: #b45309;
        }

        html[data-theme="dark"] .tonight-chip {
          background: #0f2a22;
          border-color: #1e3a32;
          color: #86efac;
        }
        html[data-theme="dark"] .tonight-chip.is-warn {
          background: #2a2210;
          border-color: #3f3416;
          color: #fcd34d;
        }
        html[data-theme="dark"] .tb-badge { background: #14532d; color: #bbf7d0; }
        html[data-theme="dark"] .is-warn .tb-badge { background: #422006; color: #fde68a; }
        html[data-theme="dark"] .tb-icon { color: #fbbf24; }
      `}</style>

      {onNavigate ? (
        <button
          type="button"
          className={`tonight-chip ${safe ? "is-safe" : "is-warn"}`}
          onClick={() => onNavigate("life")}
          title="카페인 기록하러 가기"
          aria-label="오늘 밤 카페인 마감과 예상 잔류량, 카페인 기록으로 이동"
        >
          {content}
        </button>
      ) : (
        <div className={`tonight-chip ${safe ? "is-safe" : "is-warn"}`} aria-label="오늘 밤 카페인 마감과 예상 잔류량">
          {content}
        </div>
      )}
    </>
  );
}
