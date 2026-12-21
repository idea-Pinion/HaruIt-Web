import React, { useState } from "react";
import { sendEmailCode, verifyEmailCode, signup } from "./api/auth";

function extractErrorCode(err) {
  const data = err?.data;
  if (!data || typeof data !== "object") return "";
  return data.code || data.errorCode || data.errors?.[0]?.code || "";
}

function mapVerifyErrorMessage(err) {
  const code = extractErrorCode(err);
  if (code === "A010" || code === "A011") {
    return "인증번호를 다시 받아주세요.";
  }
  if (code === "A002") {
    return "인증번호가 일치하지 않습니다.";
  }
  if (code === "A003") {
    return "인증 시도 횟수(5회)를 초과했습니다. 인증번호를 다시 받아주세요.";
  }
  return err?.message || "인증번호 확인에 실패했습니다.";
}

function mapSendErrorMessage(err) {
  const code = extractErrorCode(err);
  if (err?.status === 429 || code === "A004") {
    return "오늘 발송 횟수를 초과했어요.";
  }
  return err?.message || "인증번호 전송에 실패했어요. 이메일을 확인해 주세요.";
}

export default function SignUpPage({ onNavigate }) {
  const [emailId, setEmailId] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [name, setName] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [verifiedKey, setVerifiedKey] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [showResendPrompt, setShowResendPrompt] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const trimmedEmailId = emailId.trim();
  const trimmedCode = code.trim();
  const trimmedPassword = password.trim();
  const trimmedPasswordConfirm = passwordConfirm.trim();
  const fullEmail = `${trimmedEmailId}@gsm.hs.kr`;
  const currentVerifyKey = `${fullEmail}::${trimmedCode}`;
  const isAlreadyVerified =
    Boolean(trimmedEmailId && trimmedCode) && verifiedKey === currentVerifyKey;

  const isBusy = isSending || isVerifying || isSubmitting;

  const formatSignupError = (err) => {
    const fieldErrors = err?.data?.errors;
    if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
      const summary = fieldErrors
        .map((item) =>
          item?.field ? `${item.field}: ${item.reason || ""}` : item?.reason,
        )
        .filter(Boolean)
        .join(" / ");
      if (summary) {
        return `${err.message || "회원가입에 실패했어요."} (${summary})`;
      }
    }
    return err?.message || "회원가입 중 오류가 발생했습니다.";
  };

  // 1. 인증번호 전송 / 재전송
  const handleSendCode = async () => {
    if (isSending) return;
    if (!trimmedEmailId) {
      setErrorMsg("학교 이메일 아이디를 먼저 입력해 주세요.");
      return;
    }

    const isResend = codeSent;
    setErrorMsg("");
    setInfoMsg("");
    setShowResendPrompt(false);
    setVerifiedKey("");
    setCode("");
    setIsSending(true);

    try {
      await sendEmailCode({ email: fullEmail, purpose: "signup" });
      setCodeSent(true);
      if (isResend) {
        setInfoMsg(
          "이전 인증번호는 사용할 수 없어요. 새 인증번호를 입력해 주세요.",
        );
      } else {
        setInfoMsg(`${fullEmail} 로 인증번호가 전송되었습니다.`);
      }
    } catch (err) {
      setErrorMsg(mapSendErrorMessage(err));
      console.error("인증번호 전송 에러:", err);
    } finally {
      setIsSending(false);
    }
  };

  // 2. 인증번호 확인(중복 요청 방지) + 회원가입
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isVerifying || isSubmitting) return;

    if (
      !trimmedEmailId ||
      !trimmedCode ||
      !name.trim() ||
      !trimmedPassword ||
      !trimmedPasswordConfirm
    ) {
      setErrorMsg("모든 항목을 입력해 주세요.");
      return;
    }
    if (trimmedPassword.length < 8) {
      setErrorMsg("비밀번호는 8자 이상 입력해 주세요.");
      return;
    }
    if (trimmedPassword !== trimmedPasswordConfirm) {
      setErrorMsg("비밀번호가 서로 일치하지 않습니다.");
      return;
    }

    setErrorMsg("");
    setInfoMsg("");

    try {
      if (!isAlreadyVerified) {
        setIsVerifying(true);
        try {
          await verifyEmailCode({
            email: fullEmail,
            purpose: "signup",
            code: trimmedCode,
          });
          setVerifiedKey(currentVerifyKey);
        } catch (err) {
          const errCode = extractErrorCode(err);
          if (errCode === "A010" || errCode === "A011" || errCode === "A003") {
            setShowResendPrompt(true);
          }
          setErrorMsg(mapVerifyErrorMessage(err));
          console.error("인증번호 확인 에러:", err);
          return;
        } finally {
          setIsVerifying(false);
        }
      }

      setIsSubmitting(true);
      await signup({
        email: fullEmail,
        password: trimmedPassword,
        passwordCheck: trimmedPasswordConfirm,
        name: name.trim(),
      });

      alert("회원가입이 완료되었습니다! 로그인해 주세요.");
      if (onNavigate) onNavigate("login");
    } catch (err) {
      setErrorMsg(formatSignupError(err));
      console.error("회원가입 에러:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="web-auth-root">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');

        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
          -webkit-font-smoothing: antialiased;
        }

        html, body, #root {
          width: 100%;
          min-height: 100vh;
          background-color: #f8faf9;
          color: #111827;
        }

        .web-auth-root {
          width: 100%;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: radial-gradient(circle at 50% 0%, #ecfdf5 0%, #f8faf9 48%, #f8faf9 100%);
        }

        .web-header {
          width: 100%;
          height: 68px;
          background: rgba(255, 255, 255, 0.88);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid #e5ece8;
          display: flex;
          justify-content: center;
          padding: 0 32px;
          position: sticky;
          top: 0;
          z-index: 20;
        }

        .web-header-inner {
          width: 100%;
          max-width: 1320px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .brand-btn {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          border: none;
          background: transparent;
          cursor: pointer;
        }

        .brand-name {
          font-size: 21px;
          font-weight: 800;
          color: #065f46;
          letter-spacing: -0.5px;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .header-hint {
          font-size: 13.5px;
          color: #6b7280;
        }

        .header-login-btn {
          height: 38px;
          padding: 0 18px;
          border-radius: 9px;
          border: 1px solid #d1d5db;
          background: #ffffff;
          color: #374151;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s;
        }

        .header-login-btn:hover {
          border-color: #10b981;
          color: #059669;
          background: #f0fdf4;
        }

        .web-main {
          flex: 1;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 48px 24px 72px;
        }

        .signup-card {
          width: 100%;
          max-width: 580px;
          background: #ffffff;
          border: 1px solid #e2ebe6;
          border-radius: 22px;
          padding: 44px 48px;
          box-shadow: 0 16px 40px -20px rgba(6, 78, 59, 0.12);
        }

        .card-header {
          margin-bottom: 32px;
          text-align: left;
        }

        .card-badge {
          display: inline-block;
          padding: 5px 10px;
          border-radius: 999px;
          background: #ecfdf5;
          color: #059669;
          font-size: 12px;
          font-weight: 700;
          margin-bottom: 12px;
        }

        .card-title {
          font-size: 28px;
          font-weight: 800;
          color: #111827;
          letter-spacing: -0.6px;
        }

        .card-subtitle {
          font-size: 14.5px;
          color: #6b7280;
          margin-top: 8px;
        }

        .form-stack {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
        }

        .field-box {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          width: 100%;
          gap: 7px;
        }

        .field-label {
          display: block;
          width: 100%;
          text-align: left;
          font-size: 13.5px;
          font-weight: 700;
          color: #374151;
        }

        .email-wrap {
          width: 100%;
          height: 46px;
          border: 1px solid #d1d5db;
          border-radius: 10px;
          padding: 0 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #f9fafb;
          transition: all 0.15s;
        }

        .email-wrap:hover {
          border-color: #9ca3af;
        }

        .email-wrap:focus-within {
          background: #ffffff;
          border-color: #10b981;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.14);
        }

        .email-input {
          flex: 1;
          min-width: 0;
          border: none;
          outline: none;
          font-size: 14.5px;
          color: #111827;
          background: transparent;
        }

        .email-input::placeholder {
          color: #9ca3af;
        }

        .email-domain {
          font-size: 13.5px;
          font-weight: 700;
          color: #4b5563;
          flex-shrink: 0;
          margin-left: 8px;
        }

        .inline-row {
          width: 100%;
          display: flex;
          gap: 8px;
        }

        .web-input {
          width: 100%;
          height: 46px;
          border: 1px solid #d1d5db;
          border-radius: 10px;
          padding: 0 14px;
          font-size: 14.5px;
          color: #111827;
          background: #f9fafb;
          transition: all 0.15s;
        }

        .web-input::placeholder {
          color: #9ca3af;
        }

        .web-input:hover {
          border-color: #9ca3af;
        }

        .web-input:focus {
          outline: none;
          background: #ffffff;
          border-color: #10b981;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.14);
        }

        .send-btn {
          height: 46px;
          padding: 0 18px;
          border-radius: 10px;
          border: 1px solid #10b981;
          background: #ecfdf5;
          color: #059669;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          flex-shrink: 0;
          white-space: nowrap;
          transition: all 0.15s;
        }

        .send-btn:hover:not(:disabled) {
          background: #d1fae5;
        }

        .send-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .info-banner {
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          color: #065f46;
          font-size: 13px;
          font-weight: 600;
          padding: 10px 12px;
          border-radius: 10px;
          text-align: left;
        }

        .error-banner {
          background: #fff1f2;
          border: 1px solid #fecdd3;
          color: #be123c;
          font-size: 13px;
          font-weight: 600;
          padding: 10px 12px;
          border-radius: 10px;
          text-align: left;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .inline-resend-btn {
          padding: 5px 10px;
          border-radius: 7px;
          border: 1px solid #fda4af;
          background: #ffffff;
          color: #be123c;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          flex-shrink: 0;
        }

        .submit-btn {
          margin-top: 10px;
          width: 100%;
          height: 50px;
          border: none;
          border-radius: 12px;
          background: #10b981;
          color: #ffffff;
          font-size: 15.5px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s, transform 0.1s;
        }

        .submit-btn:hover:not(:disabled) {
          background: #059669;
        }

        .submit-btn:active:not(:disabled) {
          transform: scale(0.99);
        }

        .submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .card-footer {
          margin-top: 24px;
          padding-top: 20px;
          border-top: 1px solid #f1f5f3;
          text-align: center;
          font-size: 13.5px;
          color: #6b7280;
        }

        .footer-link {
          margin-left: 8px;
          border: none;
          background: transparent;
          color: #059669;
          font-weight: 700;
          cursor: pointer;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        @media (max-width: 640px) {
          .header-hint {
            display: none;
          }
          .signup-card {
            padding: 32px 24px;
          }
          .form-grid-2 {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <header className="web-header">
        <div className="web-header-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => onNavigate && onNavigate("main")}
          >
            <svg width="34" height="34" viewBox="0 0 72 72" fill="none">
              <rect
                x="8"
                y="14"
                width="48"
                height="46"
                rx="12"
                transform="rotate(-6 8 14)"
                fill="#10b981"
              />
              <rect
                x="14"
                y="24"
                width="37"
                height="29"
                rx="6"
                transform="rotate(-6 14 24)"
                fill="#ffffff"
              />
              <rect
                x="20"
                y="8"
                width="6"
                height="12"
                rx="3"
                transform="rotate(-6 20 8)"
                fill="#059669"
              />
              <rect
                x="39"
                y="6"
                width="6"
                height="12"
                rx="3"
                transform="rotate(-6 39 6)"
                fill="#059669"
              />
              <circle
                cx="55"
                cy="54"
                r="13"
                fill="#34d399"
                stroke="#ffffff"
                strokeWidth="3.5"
              />
              <path
                d="M50 54L53.5 57.5L60.5 50.5"
                stroke="#ffffff"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="brand-name">하루잇</span>
          </button>

          <div className="header-actions">
            <span className="header-hint">이미 계정이 있으신가요?</span>
            <button
              type="button"
              className="header-login-btn"
              onClick={() => onNavigate && onNavigate("login")}
            >
              로그인
            </button>
          </div>
        </div>
      </header>

      <main className="web-main">
        <div className="signup-card">
          <div className="card-header">
            <span className="card-badge">GSM 계정 가입</span>
            <h1 className="card-title">하루잇 회원가입</h1>
            <p className="card-subtitle">
              학교 이메일 인증 후 바로 나만의 하루 기록을 시작할 수 있어요.
            </p>
          </div>

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="field-box">
              <label className="field-label">이메일</label>
              <div className="inline-row">
                <div className="email-wrap">
                  <input
                    type="text"
                    className="email-input"
                    placeholder="s00000"
                    value={emailId}
                    onChange={(e) => setEmailId(e.target.value)}
                    disabled={isBusy}
                  />
                  <span className="email-domain">@gsm.hs.kr</span>
                </div>
                <button
                  type="button"
                  className="send-btn"
                  onClick={handleSendCode}
                  disabled={isBusy}
                >
                  {isSending
                    ? "전송 중..."
                    : codeSent
                      ? "재발송"
                      : "인증번호 전송"}
                </button>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field-box">
                <label className="field-label">인증번호</label>
                <input
                  type="text"
                  className="web-input"
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  disabled={isBusy}
                />
              </div>

              <div className="field-box">
                <label className="field-label">이름</label>
                <input
                  type="text"
                  className="web-input"
                  placeholder="이름을 입력하세요"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={isBusy}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field-box">
                <label className="field-label">비밀번호</label>
                <input
                  type="password"
                  className="web-input"
                  placeholder="8자 이상 입력"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isBusy}
                />
              </div>

              <div className="field-box">
                <label className="field-label">비밀번호 확인</label>
                <input
                  type="password"
                  className="web-input"
                  placeholder="비밀번호 재입력"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  disabled={isBusy}
                />
              </div>
            </div>

            {infoMsg && <div className="info-banner">{infoMsg}</div>}

            {errorMsg && (
              <div className="error-banner">
                <span>{errorMsg}</span>
                {showResendPrompt && (
                  <button
                    type="button"
                    className="inline-resend-btn"
                    onClick={handleSendCode}
                    disabled={isBusy}
                  >
                    재발송
                  </button>
                )}
              </div>
            )}

            <button type="submit" className="submit-btn" disabled={isBusy}>
              {isVerifying
                ? "인증번호 확인 중..."
                : isSubmitting
                  ? "가입 처리 중..."
                  : "가입하고 시작하기"}
            </button>
          </form>

          <div className="card-footer">
            <span>이미 가입한 계정이 있나요?</span>
            <button
              type="button"
              className="footer-link"
              onClick={() => onNavigate && onNavigate("login")}
            >
              로그인하기
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
