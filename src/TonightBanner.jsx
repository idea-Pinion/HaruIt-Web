import React, { useCallback, useEffect, useState } from "react";
import { getSleepPlan } from "../api/plan";

// 메인 화면 상단 "오늘 밤" 배너.
// 서버의 수면 계획(/plan/sleep)으로 카페인 마감까지 남은 시간과
// 목표 취침 시각에 몸에 남아 있을 카페인 예측량을 보여 준다.

function toDate(localDateTime) {
  // 서버는 오프셋 없는 한국 시각("2026-12-26T19:00:00")을 보내므로 브라우저 현지 시각으로 해석한다
  return localDateTime ? new Date(localDateTime) : null;
}

function formatClock(date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatRemaining(ms) {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}분`;
  return `${hours}시간 ${minutes}분`;
}

export default function TonightBanner({ onNavigate }) {
  const [plan, setPlan] = useState(null);
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(() => {
    getSleepPlan()
      .then(setPlan)
      .catch(() => setPlan(null)); // 실패하면 배너를 숨긴다 (메인 화면은 그대로 동작)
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

  const beforeCutoff = now < cutoff;
  const beforeBed = now < bed;
  const residual = plan.caffeineAtBedtimeMg ?? 0;
  const safe = plan.caffeineSafe;

  let headline;
  if (beforeCutoff) {
    headline = (
      <>
        카페인 마감까지 <strong>{formatRemaining(cutoff - now)}</strong>
        <span className="tb-sub"> ({formatClock(cutoff)}까지)</span>
      </>
    );
  } else if (beforeBed) {
    headline = (
      <>
        카페인 마감 시간이 지났어요 <span className="tb-sub">· 지금부터는 디카페인으로</span>
      </>
    );
  } else {
    headline = <>목표 취침 시각이 지났어요 <span className="tb-sub">· 오늘은 여기까지!</span></>;
  }

  return (
    <section className={`tonight-banner ${safe ? "is-safe" : "is-warn"}`} aria-label="오늘 밤 수면 준비">
      <style>{`
        .tonight-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px 20px;
          padding: 14px 18px;
          margin-bottom: 18px;
          border-radius: 14px;
          border: 1px solid #d1fae5;
          background: linear-gradient(90deg, #ecfdf5 0%, #f8fafc 100%);
          text-align: left;
        }
        .tonight-banner.is-warn {
          border-color: #fde68a;
          background: linear-gradient(90deg, #fffbeb 0%, #f8fafc 100%);
        }
        .tb-label {
          display: inline-block;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.4px;
          color: #059669;
          margin-bottom: 4px;
        }
        .is-warn .tb-label { color: #b45309; }
        .tb-headline {
          font-size: 16px;
          font-weight: 700;
          color: #0f172a;
          line-height: 1.4;
        }
        .tb-headline strong { font-weight: 900; }
        .tb-sub { font-size: 13px; font-weight: 500; color: #64748b; }
        .tb-right {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
        }
        .tb-residual {
          font-size: 13px;
          color: #334155;
        }
        .tb-residual strong { font-size: 16px; font-weight: 900; color: #0f172a; }
        .tb-badge {
          font-size: 12px;
          font-weight: 800;
          padding: 4px 10px;
          border-radius: 99px;
          background: #d1fae5;
          color: #047857;
        }
        .is-warn .tb-badge { background: #fef3c7; color: #b45309; }
        .tb-action {
          font-size: 12px;
          font-weight: 700;
          padding: 6px 12px;
          border-radius: 99px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #334155;
          cursor: pointer;
        }
        .tb-action:hover { border-color: #4ecb96; color: #047857; }

        html[data-theme="dark"] .tonight-banner {
          background: linear-gradient(90deg, #0f2a22 0%, #131c31 100%);
          border-color: #1e3a32;
        }
        html[data-theme="dark"] .tonight-banner.is-warn {
          background: linear-gradient(90deg, #2a2210 0%, #131c31 100%);
          border-color: #3f3416;
        }
        html[data-theme="dark"] .tb-headline,
        html[data-theme="dark"] .tb-residual strong { color: #f8fafc; }
        html[data-theme="dark"] .tb-residual { color: #cbd5e1; }
        html[data-theme="dark"] .tb-sub { color: #94a3b8; }
        html[data-theme="dark"] .tb-action {
          background: #0f172a;
          border-color: #334155;
          color: #e2e8f0;
        }

        @media (max-width: 640px) {
          .tonight-banner { padding: 12px 14px; }
          .tb-headline { font-size: 15px; }
          .tb-right { width: 100%; justify-content: space-between; }
        }
      `}</style>

      <div>
        <span className="tb-label">오늘 밤 · 목표 취침 {formatClock(bed)}</span>
        <div className="tb-headline">{headline}</div>
      </div>

      <div className="tb-right">
        <span className="tb-residual">
          잠들 때 몸에 남을 카페인 <strong>{residual}mg</strong>
        </span>
        <span className="tb-badge">{safe ? "숙면 OK" : "수면 방해 주의"}</span>
        {onNavigate && (
          <button type="button" className="tb-action" onClick={() => onNavigate("life")}>
            카페인 기록
          </button>
        )}
      </div>
    </section>
  );
}
