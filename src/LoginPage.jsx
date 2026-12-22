import React, { useState } from "react";
import { login } from "./api/auth";

export default function LoginPage({ onNavigate, onLoginSuccess }) {
  const [email, setEmail] = useState("test@haruit.dev");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg("이메일과 비밀번호를 입력해 주세요.");
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);

    try {
      const res = await login({ email: trimmedEmail, password });
      if (onLoginSuccess) onLoginSuccess(res);
      if (onNavigate) onNavigate("main");
    } catch (err) {
      setErrorMsg(
        err?.data?.detail ||
          err?.message ||
          "이메일 또는 비밀번호가 올바르지 않습니다.",
      );
      console.error("로그인 에러:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-root">
      <style>{`
        .login-root {
          min-height: 100vh;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #ffffff;
          font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
        }
        .login-left {
          background: linear-gradient(160deg, #ecfdf5 0%, #d1fae5 100%);
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 64px;
        }
        .login-left h2 {
          font-size: 36px;
          font-weight: 800;
          color: #064e3b;
          line-height: 1.3;
          margin-bottom: 16px;
        }
        .login-left p {
          font-size: 15px;
          color: #065f46;
          line-height: 1.6;
          max-width: 400px;
        }
        .login-right {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 24px;
        }
        .login-card {
          width: 100%;
          max-width: 420px;
        }
        .login-brand {
          text-align: center;
          font-size: 20px;
          font-weight: 800;
          color: #059669;
          margin-bottom: 14px;
        }
        .login-title {
          text-align: center;
          font-size: 30px;
          font-weight: 800;
          color: #111827;
          margin-bottom: 8px;
        }
        .login-sub {
          text-align: center;
          font-size: 14px;
          color: #6b7280;
          margin-bottom: 32px;
        }
        .field {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 16px;
        }
        .field label {
          font-size: 13px;
          font-weight: 700;
          color: #374151;
        }
        .pw-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .field input {
          width: 100%;
          height: 46px;
          border: 1px solid #d1d5db;
          border-radius: 10px;
          padding: 0 14px;
          font-size: 14px;
          outline: none;
        }
        .field input:focus {
          border-color: #10b981;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.14);
        }
        .pw-toggle {
          position: absolute;
          right: 12px;
          border: none;
          background: transparent;
          color: #6b7280;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        .error-box {
          background: #fff1f2;
          border: 1px solid #fecdd3;
          color: #be123c;
          font-size: 13px;
          font-weight: 600;
          padding: 12px;
          border-radius: 10px;
          text-align: center;
          margin-bottom: 16px;
        }
        .submit-btn {
          width: 100%;
          height: 48px;
          border: none;
          border-radius: 10px;
          background: #10b981;
          color: #ffffff;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
        }
        .submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .footer-link-wrap {
          margin-top: 20px;
          text-align: center;
          font-size: 13px;
          color: #6b7280;
        }
        .footer-link-btn {
          border: none;
          background: transparent;
          color: #059669;
          font-weight: 700;
          cursor: pointer;
          text-decoration: underline;
        }
        @media (max-width: 900px) {
          .login-root {
            grid-template-columns: 1fr;
          }
          .login-left {
            display: none;
          }
        }
      `}</style>

      <section className="login-left">
        <h2>
          매일의 기분과 시간을
          <br />
          차곡차곡 기록하는 공간
        </h2>
        <p>
          복잡한 일기 대신 색깔로 오늘의 감정을 남기고, 집중 시간과 회고를 한
          화면에서 관리해 보세요.
        </p>
      </section>

      <section className="login-right">
        <div className="login-card">
          <div className="login-brand">하루잇</div>
          <h1 className="login-title">다시 오신 걸 환영해요</h1>
          <p className="login-sub">
            계정에 로그인하고 오늘의 기록을 이어가세요.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="login-email">이메일</label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gsm.hs.kr"
                disabled={isSubmitting}
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">비밀번호</label>
              <div className="pw-wrap">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="비밀번호 입력"
                  disabled={isSubmitting}
                />
                <button
                  type="button"
                  className="pw-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "숨김" : "표시"}
                </button>
              </div>
            </div>

            {errorMsg && <div className="error-box">{errorMsg}</div>}

            <button
              type="submit"
              className="submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? "로그인 중..." : "로그인"}
            </button>
          </form>

          <div className="footer-link-wrap">
            <span>처음쓰신가요? </span>
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => onNavigate && onNavigate("signup")}
            >
              회원가입
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
