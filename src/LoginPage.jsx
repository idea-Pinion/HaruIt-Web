import React, { useState } from "react";

export default function LoginPage({ onLoginSuccess }) {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMsg("이메일과 비밀번호를 입력해 주세요.");
      return;
    }
    if (isSignup && !nickname.trim()) {
      setErrorMsg("사용하실 닉네임을 입력해 주세요.");
      return;
    }
    setErrorMsg("");
    if (onLoginSuccess) {
      onLoginSuccess({ email, nickname: nickname || email.split("@")[0] });
    }
  };

  return (
    <div className="split-auth-page">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');

        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
          -webkit-font-smoothing: antialiased;
        }

        .split-auth-page {
          width: 100%;
          min-height: 100vh;
          display: grid;
          grid-template-columns: 1.05fr 0.95fr;
          background: #ffffff;
          color: #111827;
        }

        /* 좌측: 은은한 민트 그라데이션 + 담백한 타이포그래피 */
        .showcase-side {
          background: linear-gradient(145deg, #d1fae5 0%, #e6f7ef 45%, #f4fbf8 100%);
          border-right: 1px solid #e2ece7;
          padding: 56px 64px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          text-align: center;
          position: relative;
        }

        .showcase-inner {
          width: 100%;
          max-width: 420px;
        }

        .editorial-headline {
          font-size: 32px;
          font-weight: 800;
          line-height: 1.38;
          letter-spacing: -0.7px;
          color: #064e3b;
        }

        .editorial-sub {
          margin-top: 14px;
          font-size: 15.5px;
          line-height: 1.65;
          color: #374151;
          font-weight: 400;
        }

        /* 우측 로그인 폼 영역 */
        .form-side {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 48px 36px;
          background: #ffffff;
        }

        .form-container {
          width: 100%;
          max-width: 380px;
        }

        .top-brand-logo {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 24px;
        }

        .top-brand-text {
          font-size: 21px;
          font-weight: 800;
          color: #065f46;
          letter-spacing: -0.5px;
        }

        .form-header {
          margin-bottom: 28px;
        }

        .form-title {
          font-size: 26px;
          font-weight: 800;
          color: #111827;
          letter-spacing: -0.6px;
        }

        .form-subtitle {
          font-size: 14px;
          color: #6b7280;
          margin-top: 6px;
        }

        .field-group {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .field-box {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .field-label {
          font-size: 13px;
          font-weight: 600;
          color: #374151;
        }

        .input-shell {
          position: relative;
          display: flex;
          align-items: center;
        }

        .modern-input {
          width: 100%;
          height: 46px;
          padding: 0 14px;
          border-radius: 10px;
          border: 1px solid #d1d5db;
          background: #ffffff;
          font-size: 14.5px;
          color: #111827;
          transition: border-color 0.15s, box-shadow 0.15s;
        }

        .modern-input::placeholder {
          color: #9ca3af;
        }

        .modern-input:hover {
          border-color: #9ca3af;
        }

        .modern-input:focus {
          outline: none;
          border-color: #10b981;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.14);
        }

        .pw-toggle {
          position: absolute;
          right: 12px;
          background: none;
          border: none;
          font-size: 12px;
          font-weight: 600;
          color: #6b7280;
          cursor: pointer;
        }
        .pw-toggle:hover {
          color: #111827;
        }

        .error-banner {
          background: #fff1f2;
          border: 1px solid #fecdd3;
          color: #be123c;
          font-size: 13px;
          font-weight: 600;
          padding: 10px 12px;
          border-radius: 10px;
        }

        .primary-login-btn {
          margin-top: 6px;
          width: 100%;
          height: 48px;
          border: none;
          border-radius: 10px;
          background: #10b981;
          color: #ffffff;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s, transform 0.1s;
        }

        .primary-login-btn:hover {
          background: #059669;
        }

        .primary-login-btn:active {
          transform: scale(0.99);
        }

        .divider-line {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 22px 0;
          color: #9ca3af;
          font-size: 12px;
        }
        .divider-line::before,
        .divider-line::after {
          content: '';
          flex: 1;
          height: 1px;
          background: #e5e7eb;
        }

        .guest-btn {
          width: 100%;
          height: 44px;
          border-radius: 10px;
          border: 1px solid #e5e7eb;
          background: #f9fafb;
          color: #374151;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
        }
        .guest-btn:hover {
          background: #f3f4f6;
          border-color: #d1d5db;
        }

        .auth-footer {
          margin-top: 26px;
          text-align: center;
          font-size: 13.5px;
          color: #6b7280;
        }

        .auth-switch-btn {
          margin-left: 8px;
          background: none;
          border: none;
          color: #059669;
          font-weight: 700;
          cursor: pointer;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        @media (max-width: 900px) {
          .split-auth-page {
            grid-template-columns: 1fr;
          }
          .showcase-side {
            display: none;
          }
        }
      `}</style>

      {/* 좌측: 은은한 민트 그라데이션 & 헤드라인 */}
      <section className="showcase-side">
        <div className="showcase-inner">
          <h1 className="editorial-headline">
            매일의 기분과 시간을
            <br />
            차곡차곡 기록하는 공간
          </h1>
          <p className="editorial-sub">
            복잡한 일기 대신 색깔로 오늘의 감정을 남기고,
            <br />
            집중 시간과 회고를 한 화면에서 관리해 보세요.
          </p>
        </div>
      </section>

      {/* 우측: 하루잇 로고 + 모던 로그인 폼 */}
      <section className="form-side">
        <div className="form-container">
          <div className="top-brand-logo">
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
            <span className="top-brand-text">하루잇</span>
          </div>

          <div className="form-header">
            <h2 className="form-title">
              {isSignup ? "회원가입" : "다시 오신 걸 환영해요"}
            </h2>
            <p className="form-subtitle">
              {isSignup
                ? "이메일로 간편하게 하루잇 계정을 만들어 보세요."
                : "계정에 로그인하고 오늘의 기록을 이어가세요."}
            </p>
          </div>

          <form className="field-group" onSubmit={handleSubmit}>
            {isSignup && (
              <div className="field-box">
                <label className="field-label">닉네임</label>
                <input
                  type="text"
                  className="modern-input"
                  placeholder="예: 민트러버"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                />
              </div>
            )}

            <div className="field-box">
              <label className="field-label">이메일</label>
              <input
                type="email"
                className="modern-input"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field-box">
              <label className="field-label">비밀번호</label>
              <div className="input-shell">
                <input
                  type={showPw ? "text" : "password"}
                  className="modern-input"
                  style={{ paddingRight: 52 }}
                  placeholder="비밀번호를 입력하세요"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="pw-toggle"
                  onClick={() => setShowPw(!showPw)}
                >
                  {showPw ? "숨김" : "표시"}
                </button>
              </div>
            </div>

            {errorMsg && <div className="error-banner">{errorMsg}</div>}

            <button type="submit" className="primary-login-btn">
              {isSignup ? "계정 만들기" : "로그인"}
            </button>
          </form>

          <div className="divider-line">또는</div>

          <button
            type="button"
            className="guest-btn"
            onClick={() =>
              onLoginSuccess &&
              onLoginSuccess({ email: "demo@haruit.kr", nickname: "하루잇" })
            }
          >
            로그인 없이 바로 둘러보기
          </button>

          <div className="auth-footer">
            <span>
              {isSignup ? "이미 계정이 있으신가요?" : "처음쓰신가요?"}
            </span>
            <button
              type="button"
              className="auth-switch-btn"
              onClick={() => {
                setIsSignup(!isSignup);
                setErrorMsg("");
              }}
            >
              {isSignup ? "로그인" : "회원가입"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
