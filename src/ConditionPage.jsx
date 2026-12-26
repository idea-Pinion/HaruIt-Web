import React, { useState, useEffect } from "react";
import Header from "./Header";
import {
  getConditionRecords,
  createConditionRecord,
  updateConditionRecord,
  deleteConditionRecord,
} from "./api/condition";
import {
  getTargets,
  createTarget,
  deleteTarget,
  checkTarget,
  uncheckTarget,
  getTargetAchievement,
} from "./api/target";

const MAX_TARGET_TITLE = 50;

function formatLocalDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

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

export default function ConditionPage({ onNavigate }) {
  const todayStr = formatLocalDate(new Date());

  // 서버 연동용 오늘 레코드 ID
  const [todayRecordId, setTodayRecordId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // 좌측: 컨디션 목표 상태
  const [conditionScore, setConditionScore] = useState(50);
  const [dailyOneLiner, setDailyOneLiner] = useState("");
  const [goals, setGoals] = useState([
    "잠 많이 자기 (최소 7시간 30분 확보)",
    "오전 집중 학습 블록 2시간 완수하기",
    "카페인 음료 오후 3시 이후 자제하기",
  ]);
  const [newGoalText, setNewGoalText] = useState("");
  const [isAddingGoal, setIsAddingGoal] = useState(false);

  // 우측: 수면 학습 목표 상태
  const [fatigueScore, setFatigueScore] = useState(40);
  // 규칙 = 서버 목표(/targets). 오늘 체크 여부와 달성률을 함께 보여 준다
  const [rules, setRules] = useState([]); // { id, text, checked, rate, checkedDays, totalDays }
  const [rulesLoaded, setRulesLoaded] = useState(false);
  const [ruleBusyId, setRuleBusyId] = useState(null);
  const [nextDayRule, setNextDayRule] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2500);
  };

  useEffect(() => {
    const loadConditions = async () => {
      try {
        const list = await getConditionRecords(getCurrentWeekStart());
        if (!Array.isArray(list)) return;

        const todayRecord = list.find((item) => item.recordDate === todayStr);
        if (todayRecord) {
          setTodayRecordId(todayRecord.recordId);
          if (typeof todayRecord.score === "number") {
            setConditionScore(
              todayRecord.score <= 5
                ? todayRecord.score * 20
                : todayRecord.score,
            );
          }
          if (typeof todayRecord.memo === "string") {
            setDailyOneLiner(todayRecord.memo);
          }
        }
      } catch (err) {
        console.error("컨디션 조회 에러:", err);
      }
    };

    loadConditions();
  }, [todayStr]);

  const loadAchievement = async (targetId) => {
    try {
      const a = await getTargetAchievement(targetId);
      setRules((prev) =>
        prev.map((r) =>
          r.id === targetId
            ? { ...r, rate: a.rate, checkedDays: a.checkedDays, totalDays: a.totalDays }
            : r,
        ),
      );
    } catch {
      // 달성률은 보조 정보라 실패해도 목록은 그대로 둔다
    }
  };

  useEffect(() => {
    const loadTargets = async () => {
      try {
        const list = await getTargets();
        const mapped = (Array.isArray(list) ? list : []).map((t) => ({
          id: t.targetId,
          text: t.title,
          checked: Boolean(t.checkedToday),
          rate: null,
        }));
        setRules(mapped);
        mapped.forEach((r) => loadAchievement(r.id));
      } catch (err) {
        console.error("목표 조회 에러:", err);
      } finally {
        setRulesLoaded(true);
      }
    };
    loadTargets();
  }, []);

  const handleAddGoal = (e) => {
    e.preventDefault();
    if (!newGoalText.trim()) return;
    setGoals([...goals, newGoalText.trim()]);
    setNewGoalText("");
    setIsAddingGoal(false);
  };

  // 낙관적 업데이트: 먼저 화면을 바꾸고, 서버 요청이 실패하면 되돌린다
  const toggleRule = async (id) => {
    const target = rules.find((r) => r.id === id);
    if (!target || ruleBusyId === id) return;
    const nextChecked = !target.checked;

    setRuleBusyId(id);
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, checked: nextChecked } : r)));
    try {
      if (nextChecked) await checkTarget(id, todayStr);
      else await uncheckTarget(id, todayStr);
      loadAchievement(id);
    } catch (err) {
      setRules((prev) => prev.map((r) => (r.id === id ? { ...r, checked: !nextChecked } : r)));
      showToast(err.message || "체크를 저장하지 못했어요.");
    } finally {
      setRuleBusyId(null);
    }
  };

  const handleAddRule = async () => {
    const title = nextDayRule.trim();
    if (!title) return;
    if (title.length > MAX_TARGET_TITLE) {
      showToast(`규칙은 ${MAX_TARGET_TITLE}자 이내로 적어 주세요.`);
      return;
    }
    if (rules.some((r) => r.text === title)) {
      showToast("이미 있는 규칙이에요.");
      return;
    }
    try {
      const created = await createTarget(title);
      setRules((prev) => [
        { id: created.targetId, text: created.title, checked: false, rate: null },
        ...prev,
      ]);
      loadAchievement(created.targetId);
      setNextDayRule("");
      showToast("규칙을 추가했어요. 오늘부터 체크할 수 있어요.");
    } catch (err) {
      showToast(err.message || "규칙을 추가하지 못했어요.");
    }
  };

  const handleDeleteRule = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteTarget(id);
      setRules((prev) => prev.filter((r) => r.id !== id));
      showToast("규칙을 삭제했어요.");
    } catch (err) {
      showToast(err.message || "규칙을 삭제하지 못했어요.");
    }
  };

  const persistCondition = async (memoText) => {
    setIsSaving(true);
    try {
      const apiScore = Math.max(
        1,
        Math.min(5, Math.round((Number(conditionScore) || 60) / 20)),
      );
      const payload = {
        recordDate: todayStr,
        score: apiScore,
        memo: memoText ?? "",
      };

      if (todayRecordId) {
        const updated = await updateConditionRecord(todayRecordId, payload);
        if (updated?.recordId) setTodayRecordId(updated.recordId);
        showToast("컨디션 기록이 수정되었습니다.");
      } else {
        const created = await createConditionRecord(payload);
        if (created?.recordId) setTodayRecordId(created.recordId);
        showToast("컨디션 목표 기록이 저장되었습니다.");
      }
    } catch (err) {
      console.error("컨디션 저장 에러:", err);
      showToast("서버 저장에 실패했어요. 다시 시도해 주세요.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCondition = async (e) => {
    e.preventDefault();
    await persistCondition(dailyOneLiner.trim());
  };

  const handleDeleteTodayCondition = async () => {
    if (!todayRecordId) {
      setDailyOneLiner("");
      setConditionScore(50);
      showToast("입력 내용이 초기화되었습니다.");
      return;
    }

    setIsSaving(true);
    try {
      await deleteConditionRecord(todayRecordId);
      setTodayRecordId(null);
      setDailyOneLiner("");
      setConditionScore(50);
      showToast("오늘 컨디션 기록이 삭제되었습니다.");
    } catch (err) {
      console.error("컨디션 삭제 에러:", err);
      showToast("삭제에 실패했어요.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveRoutine = async (e) => {
    e.preventDefault();
    const checkedSummary = rules
      .filter((r) => r.checked)
      .map((r) => r.text)
      .join(", ");
    const memoToSave =
      dailyOneLiner.trim() ||
      (checkedSummary ? `지킨 규칙: ${checkedSummary}` : "규칙 체크 완료");

    await persistCondition(memoToSave);
  };

  const conditionLabel =
    conditionScore < 35 ? "나쁨" : conditionScore < 75 ? "보통" : "최상";
  const fatigueLabel =
    fatigueScore < 35 ? "피곤" : fatigueScore < 75 ? "보통" : "가뿐함";
  const checkedRuleCount = rules.filter((r) => r.checked).length;

  return (
    <div className="app-root">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');
        html { overflow-y: scroll; }
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif; }
        html, body, #root { width: 100%; min-height: 100vh; background-color: #f8faf9; color: #0f172a; -webkit-font-smoothing: antialiased; }
        .app-root { width: 100%; min-height: 100vh; display: flex; flex-direction: column; }

        .page-container { width: 100%; max-width: 1320px; margin: 0 auto; padding: 28px 32px 52px; flex: 1; display: flex; flex-direction: column; }
        .welcome-strip { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 16px; margin-bottom: 24px; text-align: left; }
        .page-title { font-size: 24px; font-weight: 800; color: #0f172a; letter-spacing: -0.5px; text-align: left; margin: 0; }
        .page-subtitle { font-size: 14px; color: #64748b; margin-top: 6px; text-align: left; }
        .kpi-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
        .kpi-chip {
          background: #ffffff; border: 1px solid #e2e8f0; padding: 8px 14px; border-radius: 12px;
          display: flex; align-items: center; gap: 12px; font-size: 13px; color: #475569;
        }
        .kpi-chip strong { color: #0f172a; font-weight: 700; }

        .condition-grid-2 {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 24px;
          align-items: start;
        }

        .board-card {
          background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 28px 30px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03), 0 8px 24px rgba(15,23,42,0.03);
          display: flex; flex-direction: column; justify-content: space-between; gap: 22px;
        }

        .board-header {
          display: flex; align-items: center; justify-content: space-between;
          padding-bottom: 14px; border-bottom: 1px solid #f1f5f9;
        }
        .board-title { font-size: 19px; font-weight: 800; color: #0f172a; text-align: left; }
        .board-badge { font-size: 12.5px; font-weight: 700; color: #059669; background: #ecfdf5; padding: 4px 11px; border-radius: 99px; }

        .section-block { display: flex; flex-direction: column; gap: 10px; text-align: left; }
        .field-label { font-size: 14px; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 8px; text-align: left; }

        .slider-wrap { padding: 6px 0; }
        .mint-slider {
          -webkit-appearance: none;
          width: 100%;
          height: 6px;
          border-radius: 99px;
          outline: none;
          cursor: pointer;
        }
        .mint-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #4ecb96;
          border: 3px solid #ffffff;
          box-shadow: 0 1px 4px rgba(0,0,0,0.25);
          cursor: pointer;
        }
        .slider-ticks {
          display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; color: #475569; margin-top: 8px;
        }

        .web-input {
          width: 100%; height: 46px; padding: 0 16px; border-radius: 12px; border: 1px solid #cbd5e1;
          font-size: 14px; color: #0f172a; background: #ffffff;
        }
        .web-input:focus { outline: none; border-color: #4ecb96; box-shadow: 0 0 0 3px rgba(78, 203, 150, 0.15); }

        .add-goal-btn {
          width: 24px; height: 24px; border-radius: 7px; border: 1px solid #bbf7d0;
          background: #ecfdf5; color: #059669; font-size: 16px; font-weight: 800;
          display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
        }

        .goal-ul { list-style: none; display: flex; flex-direction: column; gap: 9px; margin-top: 4px; }
        .goal-li {
          display: flex; align-items: center; justify-content: space-between;
          padding: 10px 14px; border-radius: 11px; background: #f8faf9; border: 1px solid #e2e8f0;
          font-size: 14px; font-weight: 600; color: #1e293b; text-align: left;
        }

        .rule-list { display: flex; flex-direction: column; gap: 10px; }
        .rule-pill-btn {
          width: 100%; height: 46px; padding: 0 16px; border-radius: 12px;
          border: 1px solid #d1fae5; background: #ecfdf5; color: #065f46;
          font-size: 14px; font-weight: 700; text-align: center; cursor: pointer; transition: all 0.15s;
        }
        .rule-pill-btn:hover { background: #d1fae5; }
        .rule-pill-btn.active {
          background: #4ecb96; border-color: #4ecb96; color: #ffffff;
          box-shadow: 0 4px 12px rgba(78, 203, 150, 0.25);
        }
        .rule-pill-btn { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
        .rule-text { flex: 1; min-width: 0; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .rule-meta { display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; }
        .rule-rate { font-size: 12px; font-weight: 800; opacity: 0.85; }
        .rule-delete {
          width: 24px; height: 24px; border-radius: 7px; border: none; background: transparent;
          color: inherit; font-size: 17px; font-weight: 700; line-height: 1; cursor: pointer; opacity: 0.55;
        }
        .rule-delete:hover { opacity: 1; background: rgba(15, 23, 42, 0.08); }
        .rule-empty { font-size: 13.5px; color: #64748b; line-height: 1.6; text-align: left; margin: 0; }
        .rule-add-row { display: flex; gap: 8px; }
        .rule-add-btn {
          flex-shrink: 0; height: 46px; padding: 0 18px; border-radius: 12px; border: 1px solid #bbf7d0;
          background: #ecfdf5; color: #047857; font-size: 14px; font-weight: 800; cursor: pointer;
        }
        .rule-add-btn:hover { background: #d1fae5; }

        .save-btn {
          width: 100%; height: 48px; border-radius: 12px; border: none;
          background: #4ecb96; color: #ffffff; font-size: 15px; font-weight: 700; cursor: pointer; transition: background 0.15s;
        }
        .save-btn:hover:not(:disabled) { background: #3ab984; }
        .save-btn:disabled { opacity: 0.6; cursor: not-allowed; }

        .reset-btn {
          height: 44px; border-radius: 12px; border: 1px solid #e2e8f0;
          background: #ffffff; color: #64748b; font-size: 13.5px; font-weight: 700; cursor: pointer;
        }
        .reset-btn:hover:not(:disabled) { background: #f8fafc; color: #0f172a; }

        .toast-banner {
          position: fixed; top: 82px; left: 50%; transform: translateX(-50%);
          background: #0f172a; color: #ffffff; padding: 10px 20px; border-radius: 99px;
          font-size: 13.5px; font-weight: 600; z-index: 60; box-shadow: 0 8px 20px rgba(0,0,0,0.15);
        }

        @media (max-width: 960px) {
          .condition-grid-2 { grid-template-columns: 1fr; }
          .page-container { padding: 20px 16px 40px; }
        }
      `}</style>

      {toastMsg && <div className="toast-banner">{toastMsg}</div>}

      <Header activeNav="goal" onNavigate={onNavigate} />

      <div className="page-container">
        <div className="welcome-strip">
          <div style={{ textAlign: "left" }}>
            <h1 className="page-title">
              오늘의 컨디션과 생활 목표를 설정해 보세요
            </h1>
            <p className="page-subtitle">
              하루 컨디션과 피곤도를 점검하고, 내일 실천할 수면·학습 규칙을
              관리합니다.
            </p>
          </div>

          <div className="kpi-row">
            <div className="kpi-chip">
              <span>오늘 컨디션</span>
              <strong>{conditionLabel}</strong>
            </div>
            <div className="kpi-chip">
              <span>피곤도 상태</span>
              <strong>{fatigueLabel}</strong>
              <span style={{ color: "#e2e8f0" }}>|</span>
              <span>지킨 규칙</span>
              <strong>
                {checkedRuleCount} / {rules.length}개
              </strong>
            </div>
          </div>
        </div>

        <div className="condition-grid-2">
          {/* 좌측: 컨디션 목표 */}
          <form className="board-card" onSubmit={handleSaveCondition}>
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              <div className="board-header">
                <h2 className="board-title">컨디션 목표</h2>
                <span className="board-badge">상태: {conditionLabel}</span>
              </div>

              <div className="section-block">
                <label className="field-label">
                  오늘 컨디션 ({conditionScore}점)
                </label>
                <div className="slider-wrap">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={conditionScore}
                    onChange={(e) => setConditionScore(Number(e.target.value))}
                    className="mint-slider"
                    style={{
                      background: `linear-gradient(to right, #4ecb96 0%, #4ecb96 ${conditionScore}%, #0f172a ${conditionScore}%, #0f172a 100%)`,
                    }}
                  />
                  <div className="slider-ticks">
                    <span>나쁨</span>
                    <span>보통</span>
                    <span>최상</span>
                  </div>
                </div>
              </div>

              <div className="section-block">
                <label className="field-label">오늘 하루 한 줄 평</label>
                <input
                  type="text"
                  className="web-input"
                  placeholder="예: 급식이 맛있었다."
                  value={dailyOneLiner}
                  onChange={(e) => setDailyOneLiner(e.target.value)}
                />
              </div>

              <div className="section-block">
                <div className="field-label">
                  <span>목표</span>
                  <button
                    type="button"
                    className="add-goal-btn"
                    onClick={() => setIsAddingGoal(!isAddingGoal)}
                    title="목표 추가"
                  >
                    +
                  </button>
                </div>

                {isAddingGoal && (
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="text"
                      className="web-input"
                      style={{ height: 40 }}
                      placeholder="새 목표를 입력하세요"
                      value={newGoalText}
                      onChange={(e) => setNewGoalText(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={handleAddGoal}
                      style={{
                        padding: "0 14px",
                        borderRadius: 10,
                        border: "none",
                        background: "#4ecb96",
                        color: "#fff",
                        fontWeight: 700,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      추가
                    </button>
                  </div>
                )}

                <ul className="goal-ul">
                  {goals.map((g, idx) => (
                    <li key={idx} className="goal-li">
                      <span>• {g}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setGoals(goals.filter((_, i) => i !== idx))
                        }
                        style={{
                          border: "none",
                          background: "transparent",
                          color: "#94a3b8",
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                      >
                        삭제
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <button type="submit" className="save-btn" disabled={isSaving}>
                {isSaving
                  ? "저장 중..."
                  : todayRecordId
                    ? "기록 수정하기"
                    : "기록 저장하기"}
              </button>
              {todayRecordId && (
                <button
                  type="button"
                  className="reset-btn"
                  disabled={isSaving}
                  onClick={handleDeleteTodayCondition}
                >
                  오늘 컨디션 기록 삭제
                </button>
              )}
            </div>
          </form>

          {/* 우측: 수면 학습 목표 */}
          <form className="board-card" onSubmit={handleSaveRoutine}>
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              <div className="board-header">
                <h2 className="board-title">수면 학습 목표</h2>
                <span className="board-badge">피곤도: {fatigueLabel}</span>
              </div>

              <div className="section-block">
                <label className="field-label">오늘의 피곤도</label>
                <div className="slider-wrap">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={fatigueScore}
                    onChange={(e) => setFatigueScore(Number(e.target.value))}
                    className="mint-slider"
                    style={{
                      background: `linear-gradient(to right, #4ecb96 0%, #4ecb96 ${fatigueScore}%, #0f172a ${fatigueScore}%, #0f172a 100%)`,
                    }}
                  />
                  <div className="slider-ticks">
                    <span>피곤</span>
                    <span>보통</span>
                    <span>가뿐함</span>
                  </div>
                </div>
              </div>

              <div className="section-block">
                <label className="field-label">규칙 (오늘 지킨 것 선택)</label>
                <div className="rule-list">
                  {rulesLoaded && rules.length === 0 && (
                    <p className="rule-empty">
                      아직 규칙이 없어요. 주간 리포트의 AI 추천 목표를 추가하거나 아래에서 직접 만들어 보세요.
                    </p>
                  )}
                  {rules.map((r) => (
                    <div
                      key={r.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={r.checked}
                      className={`rule-pill-btn ${r.checked ? "active" : ""}`}
                      onClick={() => toggleRule(r.id)}
                      onKeyDown={(e) => {
                        // 안쪽 삭제(×) 버튼에서 올라온 키 입력은 무시한다 (삭제 대신 체크가 되는 것 방지)
                        if (e.target !== e.currentTarget) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleRule(r.id);
                        }
                      }}
                    >
                      <span className="rule-text">
                        {r.checked ? "✓ " : ""}
                        {r.text}
                      </span>
                      <span className="rule-meta">
                        {typeof r.rate === "number" && (
                          <span className="rule-rate">달성률 {Math.round(r.rate)}%</span>
                        )}
                        <button
                          type="button"
                          className="rule-delete"
                          aria-label={`${r.text} 삭제`}
                          onClick={(e) => handleDeleteRule(e, r.id)}
                        >
                          ×
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="section-block">
                <label className="field-label">규칙 추가</label>
                <div className="rule-add-row">
                  <input
                    type="text"
                    className="web-input"
                    placeholder="예: 자기 10분 전 핸드폰 사용하지 않기"
                    value={nextDayRule}
                    maxLength={MAX_TARGET_TITLE}
                    onChange={(e) => setNextDayRule(e.target.value)}
                    onKeyDown={(e) => {
                      // Enter로 폼 전체(컨디션 저장)가 제출되지 않게 규칙 추가만 한다
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddRule();
                      }
                    }}
                  />
                  <button type="button" className="rule-add-btn" onClick={handleAddRule}>
                    추가
                  </button>
                </div>
              </div>
            </div>

            <button type="submit" className="save-btn" disabled={isSaving}>
              {isSaving ? "저장 중..." : "기록 저장하기"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
