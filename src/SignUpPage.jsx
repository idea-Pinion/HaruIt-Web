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

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function SignUpPage({ onNavigate, onSignUpSuccess }) {
  const [email, setEmail] = useState("");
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

  const trimmedEmail = email.trim();
  const trimmedCode = code.trim();
  const trimmedPassword = password.trim();
  const trimmedPasswordConfirm = passwordConfirm.trim();
  const currentVerifyKey = `${trimmedEmail}::${trimmedCode}`;
  const isAlreadyVerified =
    Boolean(trimmedEmail && trimmedCode) && verifiedKey === currentVerifyKey;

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

  const handleSendCode = async () => {
    if (isSending) return;
    if (!trimmedEmail) {
      setErrorMsg("이메일을 먼저 입력해 주세요.");
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setErrorMsg("올바른 이메일 형식을 입력해 주세요.");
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
      await sendEmailCode({ email: trimmedEmail, purpose: "signup" });
      setCodeSent(true);
      if (isResend) {
        setInfoMsg(
          "이전 인증번호는 사용할 수 없어요. 새 인증번호를 입력해 주세요.",
        );
      } else {
        setInfoMsg(`${trimmedEmail} 로 인증번호가 전송되었습니다.`);
      }
    } catch (err) {
      setErrorMsg(mapSendErrorMessage(err));
      console.error("인증번호 전송 에러:", err);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isVerifying || isSubmitting) return;

    if (
      !trimmedEmail ||
      !trimmedCode ||
      !name.trim() ||
      !trimmedPassword ||
      !trimmedPasswordConfirm
    ) {
      setErrorMsg("모든 항목을 입력해 주세요.");
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setErrorMsg("올바른 이메일 형식을 입력해 주세요.");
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
            email: trimmedEmail,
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
        email: trimmedEmail,
        password: trimmedPassword,
        passwordCheck: trimmedPasswordConfirm,
        name: name.trim(),
      });

      alert("회원가입이 완료되었습니다! 로그인해 주세요.");
      if (onSignUpSuccess) {
        onSignUpSuccess();
      } else if (onNavigate) {
        onNavigate("login");
      }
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

        html,
        body,
        #root {
          margin: 0;
          padding: 0;
          width: 100%;
          max-width: none;
          overflow-x: hidden;
        }

        .web-auth-root,
        .web-auth-root *,
        .web-auth-root *::before,
        .web-auth-root *::after {
          box-sizing: border-box;
          font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
          -webkit-font-smoothing: antialiased;
        }

        .web-auth-root {
          width: 100%;
          max-width: none;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: radial-gradient(circle at 50% 0%, #ecfdf5 0%, #f8faf9 48%, #f8faf9 100%);
          color: #111827;
        }

        .web-main {
          flex: 1;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 48px 128px;
        }

        .signup-card {
          width: 100%;
          max-width: 600px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          padding: 36px 40px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.03), 0 16px 40px -20px rgba(6, 78, 59, 0.14);
        }

        .card-header {
          margin-bottom: 24px;
          text-align: left;
        }

        .card-title {
          font-size: 27px;
          font-weight: 800;
          color: #111827;
          letter-spacing: -0.6px;
          margin: 0;
        }

        .card-subtitle {
          font-size: 14px;
          color: #6b7280;
          margin: 6px 0 0;
        }

        .form-stack {
          display: flex;
          flex-direction: column;
          gap: 15px;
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
          gap: 6px;
        }

        .field-label {
          display: block;
          width: 100%;
          text-align: left;
          font-size: 13px;
          font-weight: 700;
          color: #374151;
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
          font-size: 14px;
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
          padding: 0 16px;
          border-radius: 10px;
          border: 1px solid #10b981;
          background: #ecfdf5;
          color: #059669;
          font-size: 13px;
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
          margin-top: 6px;
          width: 100%;
          height: 50px;
          border: none;
          border-radius: 12px;
          background: #10b981;
          color: #ffffff;
          font-size: 15px;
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
          margin-top: 20px;
          padding-top: 16px;
          border-top: 1px solid #f1f5f3;
          text-align: center;
          font-size: 13px;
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

        html[data-theme="dark"] .web-auth-root {
          background: radial-gradient(circle at 50% 0%, #064e3b 0%, #0b1120 55%, #0b1120 100%);
          color: #f1f5f9;
        }
        html[data-theme="dark"] .footer-link {
          color: #34d399;
        }
        html[data-theme="dark"] .card-subtitle,
        html[data-theme="dark"] .card-footer {
          color: #94a3b8;
        }
        html[data-theme="dark"] .signup-card {
          background: #131c31;
          border-color: #1e293b;
        }
        html[data-theme="dark"] .card-title {
          color: #f8fafc;
        }
        html[data-theme="dark"] .field-label {
          color: #cbd5e1;
        }
        html[data-theme="dark"] .web-input {
          background: #0f172a;
          border-color: #334155;
          color: #f8fafc;
        }
        html[data-theme="dark"] .send-btn {
          background: rgba(16, 185, 129, 0.14);
          border-color: #34d399;
          color: #6ee7b7;
        }
        html[data-theme="dark"] .card-footer {
          border-top-color: #1e293b;
        }

        @media (max-width: 1440px) {
          .web-main {
            padding-left: 56px;
            padding-right: 56px;
          }
        }

        @media (max-width: 640px) {
          .web-main {
            padding-left: 20px;
            padding-right: 20px;
          }
          .signup-card {
            padding: 24px 20px;
          }
          .form-grid-2 {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <main className="web-main">
        <div className="signup-card">
          <div className="card-header">
            <h1 className="card-title">회원가입</h1>
            <p className="card-subtitle">
              이메일 인증 후 바로 나만의 하루 기록을 시작할 수 있어요.
            </p>
          </div>

          <form
            className="form-stack"
            onSubmit={handleSubmit}
            autoComplete="off"
          >
            <div className="field-box">
              <label className="field-label" htmlFor="signup-email">
                이메일
              </label>
              <div className="inline-row">
                <input
                  id="signup-email"
                  name="signup-email"
                  type="email"
                  autoComplete="off"
                  className="web-input"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isBusy}
                />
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
                <label className="field-label" htmlFor="signup-code">
                  인증번호
                </label>
                <input
                  id="signup-code"
                  name="signup-code"
                  type="text"
                  autoComplete="one-time-code"
                  className="web-input"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  disabled={isBusy}
                />
              </div>

              <div className="field-box">
                <label className="field-label" htmlFor="signup-name">
                  이름
                </label>
                <input
                  id="signup-name"
                  name="signup-name"
                  type="text"
                  autoComplete="name"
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
                <label className="field-label" htmlFor="signup-password">
                  비밀번호
                </label>
                <input
                  id="signup-password"
                  name="signup-password"
                  type="password"
                  autoComplete="new-password"
                  className="web-input"
                  placeholder="8자 이상 입력"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isBusy}
                />
              </div>

              <div className="field-box">
                <label
                  className="field-label"
                  htmlFor="signup-password-confirm"
                >
                  비밀번호 확인
                </label>
                <input
                  id="signup-password-confirm"
                  name="signup-password-confirm"
                  type="password"
                  autoComplete="new-password"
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
