import React, { useState, useEffect } from "react";
import Header from "./Header";
import {
  getMyProfile,
  updateMyProfile,
  deleteMyAccount,
  changeMyPassword,
} from "./api/user";
import { getLifetimeReport } from "./api/report";
import { THEME_STORAGE_KEY, THEME_CHANGE_EVENT, setGlobalTheme } from "./theme";

const RECORDS_RESET_KEY = "haruit_records_reset_at";
const TIMER_STORAGE_KEY = "haruit_main_timer_v1";

function readInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)?.trim();
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // 스토리지 접근 불가 시 무시
  }
  const attr = document.documentElement.dataset.theme;
  return attr === "dark" ? "dark" : "light";
}

function hasRecordsReset() {
  try {
    return Boolean(localStorage.getItem(RECORDS_RESET_KEY));
  } catch {
    return false;
  }
}

export default function MyPage({ onNavigate, onLogout, theme, onThemeChange }) {
  const [userName, setUserName] = useState("1100 홍길동");
  const [schoolName, setSchoolName] =
    useState("광주 소프트웨어 마이스터고등학교");
  const [userEmail, setUserEmail] = useState("honggildong@gsm.hs.kr");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(userName);
  const [draftSchool, setDraftSchool] = useState(schoolName);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [stats, setStats] = useState(() =>
    hasRecordsReset()
      ? { studyHours: 0, sleepHours: 0, caffeineCount: 0 }
      : { studyHours: 28, sleepHours: 6, caffeineCount: 8 },
  );

  const [themeMode, setThemeMode] = useState(() => theme || readInitialTheme());
  const [confirmModal, setConfirmModal] = useState(null);
  const [passwordModal, setPasswordModal] = useState(null);
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2500);
  };

  useEffect(() => {
    if (theme === "dark" || theme === "light") {
      setThemeMode(theme);
    }
  }, [theme]);

  useEffect(() => {
    const syncTheme = (event) => {
      const next = event?.detail || readInitialTheme();
      if (next === "dark" || next === "light") {
        setThemeMode(next);
      }
    };
    window.addEventListener(THEME_CHANGE_EVENT, syncTheme);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, syncTheme);
  }, []);

  const handleSelectTheme = (nextMode) => {
    setThemeMode(nextMode);
    if (typeof onThemeChange === "function") {
      onThemeChange(nextMode);
    } else {
      setGlobalTheme(nextMode);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadMyData = async () => {
      try {
        const me = await getMyProfile();
        if (!cancelled && me) {
          const nextName = me.name || me.userName || me.nickname;
          const nextSchool = me.school || me.schoolName;
          const nextEmail = me.email;
          if (nextName) {
            setUserName(nextName);
            setDraftName(nextName);
          }
          if (nextSchool) {
            setSchoolName(nextSchool);
            setDraftSchool(nextSchool);
          }
          if (nextEmail) {
            setUserEmail(nextEmail);
          }
        }
      } catch (err) {
        console.error("내 정보 조회 에러:", err);
      }

      if (hasRecordsReset()) return;

      try {
        const report = await getLifetimeReport();
        if (!cancelled && report) {
          const studyMins = Number(
            report.totalStudyMinutes ?? report.studyMinutes ?? 0,
          );
          const avgSleepMins = Number(
            report.avgSleepMinutes ?? report.sleepMinutes ?? 0,
          );
          const caffeineTotal = Number(
            report.totalCaffeineCount ??
              report.caffeineCount ??
              report.caffeineIntakeCount ??
              0,
          );

          setStats((prev) => ({
            studyHours:
              studyMins > 0
                ? Math.round((studyMins / 60) * 10) / 10
                : prev.studyHours,
            sleepHours:
              avgSleepMins > 0
                ? Math.round((avgSleepMins / 60) * 10) / 10
                : prev.sleepHours,
            caffeineCount:
              Number.isFinite(caffeineTotal) && caffeineTotal > 0
                ? caffeineTotal
                : prev.caffeineCount,
          }));
        }
      } catch (err) {
        console.error("누적 리포트 조회 에러:", err);
      }
    };

    loadMyData();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const trimmedName = draftName.trim();
    const trimmedSchool = draftSchool.trim();
    if (!trimmedName && !trimmedSchool) return;

    setIsSubmitting(true);
    try {
      const nextName = trimmedName || userName;
      const nextSchool = trimmedSchool || schoolName;
      const updated = await updateMyProfile({
        name: nextName,
        school: nextSchool,
      });
      const savedName = updated?.nickname || updated?.name || nextName;
      const savedSchool = updated?.school || nextSchool;
      setUserName(savedName);
      setSchoolName(savedSchool);
      setDraftName(savedName);
      setDraftSchool(savedSchool);
      setIsEditingProfile(false);
      showToast("프로필 정보가 저장되었습니다.");
    } catch (err) {
      console.error("프로필 수정 에러:", err);
      showToast(
        err?.message || "프로필 저장에 실패했어요. 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openPwModal = (type) => {
    setOldPw("");
    setNewPw("");
    setConfirmPw("");
    setPwError("");
    setPasswordModal(type);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!oldPw || !newPw || !confirmPw) {
      setPwError("모든 비밀번호 입력칸을 채워주세요.");
      return;
    }
    if (newPw !== confirmPw) {
      setPwError("새 비밀번호와 확인 비밀번호가 일치하지 않습니다.");
      return;
    }

    if (passwordModal === "screenLock") {
      setPasswordModal(null);
      showToast("화면 잠금 비밀번호가 설정되었습니다.");
      return;
    }

    setIsSubmitting(true);
    try {
      await changeMyPassword({
        currentPassword: oldPw,
        newPassword: newPw,
      });
      setPasswordModal(null);
      showToast("비밀번호가 성공적으로 변경되었습니다.");
    } catch (err) {
      console.error("비밀번호 변경 에러:", err);
      setPwError(
        err?.message ||
          "비밀번호 변경에 실패했어요. 현재 비밀번호를 확인해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmAction = async () => {
    if (confirmModal === "logout") {
      setConfirmModal(null);
      if (typeof onLogout === "function") {
        onLogout();
      } else if (onNavigate) {
        onNavigate("login");
      }
      return;
    }

    if (confirmModal === "withdraw") {
      setIsSubmitting(true);
      try {
        await deleteMyAccount();
        setConfirmModal(null);
        if (typeof onLogout === "function") {
          onLogout();
        } else if (onNavigate) {
          onNavigate("login");
        }
      } catch (err) {
        console.error("회원 탈퇴 에러:", err);
        showToast(err?.message || "회원 탈퇴 처리에 실패했어요.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (confirmModal === "reset") {
      setStats({ studyHours: 0, sleepHours: 0, caffeineCount: 0 });
      try {
        localStorage.setItem(RECORDS_RESET_KEY, String(Date.now()));
        sessionStorage.removeItem(TIMER_STORAGE_KEY);
      } catch {
        // 스토리지 접근 불가 시 무시
      }
      window.dispatchEvent(new CustomEvent("haruit:records-reset"));
      setConfirmModal(null);
      showToast("기록과 캘린더 통계가 초기화되었습니다.");
    }
  };

  const isDark = themeMode === "dark";

  const CONFIRM_INFO = {
    withdraw: {
      title: "회원 탈퇴 하시겠습니까?",
      desc: "14일 이내에 같은 이메일을 사용한 계정을 만들거나 사용하실 수 없습니다.",
      confirmLabel: "탈퇴하기",
    },
    logout: {
      title: "로그아웃 하시겠습니까?",
      desc: "언제든 다시 이 계정으로 로그인 할 수 있습니다.",
      confirmLabel: "로그아웃",
    },
    reset: {
      title: "기록 초기화를 하시겠습니까?",
      desc: "한 번 초기화한 데이터는 복구가 불가능합니다.",
      confirmLabel: "초기화 실행",
    },
  };

  return (
    <div className={`app-root ${isDark ? "dark-theme" : ""}`}>
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');

        html,
        body,
        #root {
          margin: 0;
          padding: 0;
          width: 100%;
          max-width: none;
          overflow-x: hidden;
        }

        .app-root,
        .app-root *,
        .app-root *::before,
        .app-root *::after {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
        }

        .app-root {
          width: 100%;
          max-width: none;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background-color: #f8faf9;
          color: #0f172a;
          -webkit-font-smoothing: antialiased;
          transition: background-color 0.2s ease, color 0.2s ease;
        }

        .app-root.dark-theme,
        html[data-theme="dark"] .app-root {
          background-color: #0b1120;
          color: #f1f5f9;
        }

        .page-container {
          width: 100%;
          max-width: none;
          margin: 0;
          padding: 34px 128px 56px;
          display: flex;
          flex-direction: column;
          gap: 22px;
        }

        .web-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.03), 0 8px 20px rgba(15, 23, 42, 0.03);
          transition: background-color 0.2s, border-color 0.2s;
        }
        .dark-theme .web-card,
        html[data-theme="dark"] .web-card {
          background: #131c31;
          border-color: #1e293b;
          color: #f8fafc;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
        }

        .profile-card {
          padding: 26px 30px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          position: relative;
          overflow: hidden;
        }

        .profile-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3.5px;
          background: linear-gradient(90deg, #4ecb96 0%, #a7f3d0 100%);
        }

        .profile-left {
          display: flex;
          align-items: center;
          gap: 20px;
          flex: 1;
        }

        .avatar-circle {
          width: 70px;
          height: 70px;
          border-radius: 18px;
          background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
          border: 1.5px solid #6ee7b7;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          color: #059669;
        }
        .dark-theme .avatar-circle,
        html[data-theme="dark"] .avatar-circle {
          background: rgba(78, 203, 150, 0.14);
          border-color: rgba(78, 203, 150, 0.4);
          color: #4ecb96;
        }

        .profile-meta {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          text-align: left;
          gap: 6px;
        }

        .profile-name-line {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .profile-name {
          font-size: 22px;
          font-weight: 800;
          letter-spacing: -0.4px;
          color: #0f172a;
        }
        .dark-theme .profile-name,
        html[data-theme="dark"] .profile-name {
          color: #f8fafc;
        }

        .school-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 10px;
          border-radius: 99px;
          background: #f0fdf7;
          border: 1px solid #bbf7d0;
          color: #047857;
          font-size: 12.5px;
          font-weight: 700;
        }
        .dark-theme .school-badge,
        html[data-theme="dark"] .school-badge {
          background: rgba(78, 203, 150, 0.12);
          border-color: rgba(78, 203, 150, 0.3);
          color: #6ee7b7;
        }

        .profile-email {
          font-size: 13.5px;
          color: #64748b;
          font-weight: 500;
        }
        .dark-theme .profile-email,
        html[data-theme="dark"] .profile-email {
          color: #94a3b8;
        }

        .outline-btn {
          height: 38px;
          padding: 0 16px;
          border-radius: 10px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #334155;
          font-size: 13.5px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          transition: all 0.15s;
          flex-shrink: 0;
        }
        .outline-btn:hover:not(:disabled) {
          background: #f8fafc;
          border-color: #94a3b8;
          color: #0f172a;
        }
        .dark-theme .outline-btn,
        html[data-theme="dark"] .outline-btn {
          background: #1e293b;
          border-color: #334155;
          color: #e2e8f0;
        }
        .dark-theme .outline-btn:hover:not(:disabled),
        html[data-theme="dark"] .outline-btn:hover:not(:disabled) {
          background: #273549;
        }

        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }

        .kpi-card {
          padding: 22px 24px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          text-align: left;
        }

        .kpi-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .kpi-label {
          font-size: 13.5px;
          font-weight: 700;
          color: #64748b;
        }
        .dark-theme .kpi-label,
        html[data-theme="dark"] .kpi-label {
          color: #94a3b8;
        }

        .kpi-icon-box {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: #f0fdf7;
          color: #10b981;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .dark-theme .kpi-icon-box,
        html[data-theme="dark"] .kpi-icon-box {
          background: rgba(78, 203, 150, 0.14);
          color: #4ecb96;
        }

        .kpi-number-row {
          display: flex;
          align-items: baseline;
          gap: 6px;
        }

        .kpi-number {
          font-size: 32px;
          font-weight: 800;
          letter-spacing: -0.8px;
          font-variant-numeric: tabular-nums;
          color: #0f172a;
        }
        .dark-theme .kpi-number,
        html[data-theme="dark"] .kpi-number {
          color: #f8fafc;
        }

        .kpi-unit {
          font-size: 15px;
          font-weight: 700;
          color: #64748b;
        }
        .dark-theme .kpi-unit,
        html[data-theme="dark"] .kpi-unit {
          color: #cbd5e1;
        }

        .kpi-progress-track {
          width: 100%;
          height: 6px;
          border-radius: 99px;
          background: #f1f5f9;
          overflow: hidden;
        }
        .dark-theme .kpi-progress-track,
        html[data-theme="dark"] .kpi-progress-track {
          background: #1e293b;
        }

        .kpi-progress-fill {
          height: 100%;
          border-radius: 99px;
          background: #4ecb96;
          transition: width 0.3s ease;
        }

        .kpi-footnote {
          font-size: 12px;
          color: #94a3b8;
          font-weight: 500;
        }

        .settings-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
          align-items: start;
        }

        .settings-panel {
          padding: 24px 26px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          text-align: left;
        }

        .panel-header {
          padding-bottom: 12px;
          border-bottom: 1px solid #f1f5f9;
        }
        .dark-theme .panel-header,
        html[data-theme="dark"] .panel-header {
          border-bottom-color: #1e293b;
        }

        .panel-title {
          font-size: 16px;
          font-weight: 800;
          color: #0f172a;
        }
        .dark-theme .panel-title,
        html[data-theme="dark"] .panel-title {
          color: #f8fafc;
        }

        .panel-desc {
          font-size: 12.5px;
          color: #64748b;
          margin-top: 3px;
        }
        .dark-theme .panel-desc,
        html[data-theme="dark"] .panel-desc {
          color: #94a3b8;
        }

        .setting-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 12px 0;
        }

        .setting-row + .setting-row {
          border-top: 1px solid #f1f5f9;
        }
        .dark-theme .setting-row + .setting-row,
        html[data-theme="dark"] .setting-row + .setting-row {
          border-top-color: #1e293b;
        }

        .setting-info-title {
          font-size: 14.5px;
          font-weight: 700;
          color: #0f172a;
        }
        .dark-theme .setting-info-title,
        html[data-theme="dark"] .setting-info-title {
          color: #f8fafc;
        }

        .setting-info-sub {
          font-size: 12.5px;
          color: #64748b;
          margin-top: 2px;
        }
        .dark-theme .setting-info-sub,
        html[data-theme="dark"] .setting-info-sub {
          color: #94a3b8;
        }

        .segmented-control {
          display: inline-flex;
          background: #f1f5f9;
          padding: 4px;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
        }
        .dark-theme .segmented-control,
        html[data-theme="dark"] .segmented-control {
          background: #0b1120;
          border-color: #334155;
        }

        .segment-btn {
          padding: 6px 14px;
          border: none;
          border-radius: 7px;
          background: transparent;
          font-size: 13px;
          font-weight: 700;
          color: #64748b;
          cursor: pointer;
          transition: all 0.15s;
        }

        .segment-btn.active {
          background: #ffffff;
          color: #0f172a;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
        }
        .dark-theme .segment-btn.active,
        html[data-theme="dark"] .segment-btn.active {
          background: #4ecb96;
          color: #064e3b;
        }

        .danger-ghost-btn {
          height: 36px;
          padding: 0 14px;
          border-radius: 9px;
          border: 1px solid #fecdd3;
          background: #fff1f2;
          color: #e11d48;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s;
          flex-shrink: 0;
        }
        .danger-ghost-btn:hover:not(:disabled) {
          background: #e11d48;
          color: #ffffff;
          border-color: #e11d48;
        }
        .dark-theme .danger-ghost-btn,
        html[data-theme="dark"] .danger-ghost-btn {
          background: rgba(225, 29, 72, 0.14);
          border-color: rgba(225, 29, 72, 0.35);
          color: #fda4af;
        }
        .dark-theme .danger-ghost-btn:hover:not(:disabled),
        html[data-theme="dark"] .danger-ghost-btn:hover:not(:disabled) {
          background: #e11d48;
          color: #ffffff;
        }

        .inline-edit-form {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          align-items: center;
          width: 100%;
        }

        .web-input {
          height: 38px;
          padding: 0 12px;
          border-radius: 9px;
          border: 1px solid #cbd5e1;
          font-size: 14px;
          background: #ffffff;
          color: #0f172a;
        }
        .dark-theme .web-input,
        html[data-theme="dark"] .web-input {
          background: #0f172a;
          border-color: #334155;
          color: #f8fafc;
        }
        .web-input:focus {
          outline: none;
          border-color: #4ecb96;
          box-shadow: 0 0 0 3px rgba(78, 203, 150, 0.16);
        }

        .mint-primary-btn {
          height: 38px;
          padding: 0 16px;
          border-radius: 9px;
          border: none;
          background: #4ecb96;
          color: #ffffff;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s;
        }
        .mint-primary-btn:hover:not(:disabled) {
          background: #3ab984;
        }

        .modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.45);
          backdrop-filter: blur(3px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          padding: 16px;
        }

        .modal-card {
          width: 100%;
          max-width: 400px;
          background: #ffffff;
          color: #0f172a;
          border-radius: 18px;
          padding: 26px;
          box-shadow: 0 20px 44px rgba(0, 0, 0, 0.18);
          text-align: left;
        }
        .dark-theme .modal-card,
        html[data-theme="dark"] .modal-card {
          background: #131c31;
          border: 1px solid #1e293b;
          color: #f8fafc;
        }

        .modal-title {
          font-size: 18px;
          font-weight: 800;
        }

        .modal-desc {
          font-size: 13.5px;
          color: #475569;
          line-height: 1.5;
          margin-top: 8px;
        }
        .dark-theme .modal-desc,
        html[data-theme="dark"] .modal-desc {
          color: #cbd5e1;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          margin-top: 22px;
        }

        .pw-field-group {
          display: flex;
          flex-direction: column;
          gap: 14px;
          margin-top: 18px;
        }

        .pw-label {
          display: block;
          font-size: 13px;
          font-weight: 700;
          color: #334155;
          margin-bottom: 6px;
        }
        .dark-theme .pw-label,
        html[data-theme="dark"] .pw-label {
          color: #cbd5e1;
        }

        .pw-input {
          width: 100%;
          height: 42px;
          padding: 0 12px;
          border-radius: 10px;
          border: 1px solid #cbd5e1;
          font-size: 14px;
          background: #ffffff;
          color: #0f172a;
        }
        .dark-theme .pw-input,
        html[data-theme="dark"] .pw-input {
          background: #0f172a;
          border-color: #334155;
          color: #f8fafc;
        }
        .pw-input:focus {
          outline: none;
          border-color: #4ecb96;
          box-shadow: 0 0 0 3px rgba(78, 203, 150, 0.16);
        }

        .pw-error {
          margin-top: 10px;
          font-size: 12.5px;
          font-weight: 600;
          color: #e11d48;
        }

        .toast-banner {
          position: fixed;
          top: 82px;
          left: 50%;
          transform: translateX(-50%);
          background: #0f172a;
          color: #ffffff;
          padding: 10px 20px;
          border-radius: 99px;
          font-size: 13.5px;
          font-weight: 600;
          z-index: 120;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
        }

        @media (max-width: 1440px) {
          .page-container {
            padding: 28px 56px 48px;
          }
        }

        @media (max-width: 900px) {
          .kpi-grid,
          .settings-grid {
            grid-template-columns: 1fr;
          }
          .profile-card {
            flex-direction: column;
            align-items: flex-start;
          }
          .page-container {
            padding: 22px 20px 44px;
          }
        }
      `}</style>

      {toastMsg && <div className="toast-banner">{toastMsg}</div>}

      <Header activeNav="my" onNavigate={onNavigate} />

      <div className="page-container">
        <section className="web-card profile-card">
          <div className="profile-left">
            <div className="avatar-circle">
              <svg
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M5 20a7 7 0 0 1 14 0" />
              </svg>
            </div>

            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} className="inline-edit-form">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="web-input"
                  placeholder="학번 및 이름"
                  style={{ width: 180, fontWeight: 700 }}
                />
                <input
                  type="text"
                  value={draftSchool}
                  onChange={(e) => setDraftSchool(e.target.value)}
                  className="web-input"
                  placeholder="소속 학교"
                  style={{ width: 250 }}
                />
                <button
                  type="submit"
                  className="mint-primary-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "저장 중..." : "저장하기"}
                </button>
                <button
                  type="button"
                  className="outline-btn"
                  disabled={isSubmitting}
                  onClick={() => setIsEditingProfile(false)}
                >
                  취소
                </button>
              </form>
            ) : (
              <div className="profile-meta">
                <div className="profile-name-line">
                  <span className="profile-name">{userName}</span>
                  <span className="school-badge">{schoolName}</span>
                </div>
                <span className="profile-email">{userEmail}</span>
              </div>
            )}
          </div>

          {!isEditingProfile && (
            <button
              type="button"
              className="outline-btn"
              onClick={() => {
                setDraftName(userName);
                setDraftSchool(schoolName);
                setIsEditingProfile(true);
              }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              <span>프로필 수정</span>
            </button>
          )}
        </section>

        <section className="kpi-grid">
          <div className="web-card kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">누적 공부시간</span>
              <span className="kpi-icon-box">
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
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </span>
            </div>
            <div className="kpi-number-row">
              <span className="kpi-number">{stats.studyHours}</span>
              <span className="kpi-unit">시간 (h)</span>
            </div>
            <div className="kpi-progress-track">
              <div
                className="kpi-progress-fill"
                style={{
                  width: `${Math.min(100, (stats.studyHours / 40) * 100)}%`,
                }}
              />
            </div>
            <span className="kpi-footnote">월간 권장 목표 40시간 기준</span>
          </div>

          <div className="web-card kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">평균 수면 시간</span>
              <span className="kpi-icon-box">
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
              </span>
            </div>
            <div className="kpi-number-row">
              <span className="kpi-number">{stats.sleepHours}</span>
              <span className="kpi-unit">시간 (h)</span>
            </div>
            <div className="kpi-progress-track">
              <div
                className="kpi-progress-fill"
                style={{
                  width: `${Math.min(100, (stats.sleepHours / 8) * 100)}%`,
                }}
              />
            </div>
            <span className="kpi-footnote">적정 수면 권장 7~8시간 기준</span>
          </div>

          <div className="web-card kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">카페인 마신 횟수</span>
              <span className="kpi-icon-box">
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
                  <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                  <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                </svg>
              </span>
            </div>
            <div className="kpi-number-row">
              <span className="kpi-number">{stats.caffeineCount}</span>
              <span className="kpi-unit">잔 (cn.)</span>
            </div>
            <div className="kpi-progress-track">
              <div
                className="kpi-progress-fill"
                style={{
                  width: `${Math.min(100, (stats.caffeineCount / 15) * 100)}%`,
                }}
              />
            </div>
            <span className="kpi-footnote">최근 30일 누적 섭취 기록</span>
          </div>
        </section>

        <section className="settings-grid">
          <div className="web-card settings-panel">
            <div className="panel-header">
              <h2 className="panel-title">화면 및 보안 설정</h2>
              <p className="panel-desc">
                테마 모드와 잠금·계정 비밀번호를 관리합니다.
              </p>
            </div>

            <div className="setting-row">
              <div>
                <div className="setting-info-title">화면 테마</div>
                <div className="setting-info-sub">
                  라이트 모드와 다크 모드를 전환합니다.
                </div>
              </div>
              <div className="segmented-control">
                <button
                  type="button"
                  className={`segment-btn ${
                    themeMode === "light" ? "active" : ""
                  }`}
                  onClick={() => handleSelectTheme("light")}
                >
                  라이트 모드
                </button>
                <button
                  type="button"
                  className={`segment-btn ${
                    themeMode === "dark" ? "active" : ""
                  }`}
                  onClick={() => handleSelectTheme("dark")}
                >
                  다크 모드
                </button>
              </div>
            </div>

            <div className="setting-row">
              <div>
                <div className="setting-info-title">화면 잠금 비밀번호</div>
                <div className="setting-info-sub">
                  앱 진입 시 사용할 잠금 비밀번호를 설정합니다.
                </div>
              </div>
              <button
                type="button"
                className="outline-btn"
                onClick={() => openPwModal("screenLock")}
              >
                비밀번호 설정
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div className="setting-info-title">계정 비밀번호 변경</div>
                <div className="setting-info-sub">
                  현재 비밀번호를 확인한 뒤 새 비밀번호로 변경합니다.
                </div>
              </div>
              <button
                type="button"
                className="outline-btn"
                onClick={() => openPwModal("account")}
              >
                비밀번호 변경
              </button>
            </div>
          </div>

          <div className="web-card settings-panel">
            <div className="panel-header">
              <h2 className="panel-title">데이터 및 계정 관리</h2>
              <p className="panel-desc">
                기록 초기화, 로그아웃 및 회원 탈퇴를 진행합니다.
              </p>
            </div>

            <div className="setting-row">
              <div>
                <div className="setting-info-title">기록 초기화</div>
                <div className="setting-info-sub">
                  누적 통계와 타이머·캘린더 로컬 상태를 초기화합니다.
                </div>
              </div>
              <button
                type="button"
                className="danger-ghost-btn"
                onClick={() => setConfirmModal("reset")}
              >
                초기화
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div className="setting-info-title">로그아웃</div>
                <div className="setting-info-sub">
                  현재 세션에서 로그아웃하고 로그인 화면으로 이동합니다.
                </div>
              </div>
              <button
                type="button"
                className="outline-btn"
                onClick={() => setConfirmModal("logout")}
              >
                로그아웃
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div className="setting-info-title">회원 탈퇴</div>
                <div className="setting-info-sub">
                  계정을 삭제하며 14일간 동일 이메일 재가입이 제한됩니다.
                </div>
              </div>
              <button
                type="button"
                className="danger-ghost-btn"
                onClick={() => setConfirmModal("withdraw")}
              >
                회원 탈퇴
              </button>
            </div>
          </div>
        </section>
      </div>

      {passwordModal && (
        <div className="modal-backdrop" onClick={() => setPasswordModal(null)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handlePasswordSubmit}
          >
            <h3 className="modal-title">
              {passwordModal === "screenLock"
                ? "화면 잠금 비밀번호 설정"
                : "계정 비밀번호 변경"}
            </h3>
            <p className="modal-desc">
              {passwordModal === "screenLock"
                ? "현재 비밀번호와 새 잠금 비밀번호를 입력해 주세요."
                : "현재 비밀번호를 확인한 뒤 새 비밀번호를 입력해 주세요."}
            </p>

            <div className="pw-field-group">
              <div>
                <label className="pw-label">현재 비밀번호</label>
                <input
                  type="password"
                  className="pw-input"
                  value={oldPw}
                  onChange={(e) => setOldPw(e.target.value)}
                  placeholder="현재 비밀번호"
                />
              </div>
              <div>
                <label className="pw-label">새 비밀번호</label>
                <input
                  type="password"
                  className="pw-input"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="새 비밀번호"
                />
              </div>
              <div>
                <label className="pw-label">새 비밀번호 확인</label>
                <input
                  type="password"
                  className="pw-input"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="새 비밀번호 확인"
                />
              </div>
            </div>

            {pwError && <p className="pw-error">{pwError}</p>}

            <div className="modal-actions">
              <button
                type="button"
                className="outline-btn"
                disabled={isSubmitting}
                onClick={() => setPasswordModal(null)}
              >
                취소
              </button>
              <button
                type="submit"
                className="mint-primary-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? "처리 중..." : "저장하기"}
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmModal && CONFIRM_INFO[confirmModal] && (
        <div className="modal-backdrop" onClick={() => setConfirmModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">{CONFIRM_INFO[confirmModal].title}</h3>
            <p className="modal-desc">{CONFIRM_INFO[confirmModal].desc}</p>

            <div className="modal-actions">
              <button
                type="button"
                className="outline-btn"
                disabled={isSubmitting}
                onClick={() => setConfirmModal(null)}
              >
                취소
              </button>
              <button
                type="button"
                className={
                  confirmModal === "logout"
                    ? "mint-primary-btn"
                    : "danger-ghost-btn"
                }
                disabled={isSubmitting}
                onClick={handleConfirmAction}
              >
                {isSubmitting
                  ? "처리 중..."
                  : CONFIRM_INFO[confirmModal].confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
