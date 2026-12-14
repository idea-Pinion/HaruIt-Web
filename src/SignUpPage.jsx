import React, { useState } from "react";

export default function SignUpPage({ onNavigate }) {
  const [emailId, setEmailId] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [name, setName] = useState("");
  const [codeSent, setCodeSent] = useState(false);

  const handleSendCode = () => {
    if (!emailId.trim()) {
      alert("학교 이메일 아이디를 먼저 입력해 주세요.");
      return;
    }
    setCodeSent(true);
    alert(`${emailId}@gsm.hs.kr 로 인증번호가 전송되었습니다.`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onNavigate) onNavigate("main");
  };

  return (
    <div className="simple-auth-root">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif; }
        html, body, #root { width: 100%; min-height: 100vh; background-color: #f8faf9; color: #0f172a; -webkit-font-smoothing: antialiased; }

        .simple-auth-root {
          width: 100%;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: #f8faf9;
        }

        .top-bar {
          width: 100%;
          height: 64px;
          background: #ffffff;
          border-bottom: 1px solid #e5ece8;
          display: flex;
          justify-content: center;
          padding: 0 32px;
        }

        .top-bar-inner {
          width: 100%;
          max-width: 1320px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .logo-group {
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
        }

        .logo-text {
          font-size: 21px;
          font-weight: 800;
          color: #4ecb96;
          letter-spacing: -0.5px;
        }

        .top-login-link {
          border: none;
          background: transparent;
          font-size: 14px;
          font-weight: 700;
          color: #475569;
          cursor: pointer;
        }
        .top-login-link:hover {
          color: #059669;
        }

        .main-wrap {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 20px 60px;
        }

        .signup-box {
          width: 100%;
          max-width: 560px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 18px;
          padding: 40px 44px;
        }

        .box-header {
          margin-bottom: 28px;
          text-align: left;
        }

        .box-title {
          font-size: 23px;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.5px;
        }

        .box-sub {
          font-size: 14px;
          color: #64748b;
          margin-top: 6px;
        }

        .form-list {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .field-item {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          width: 100%;
        }

        .field-label {
          display: block;
          width: 100%;
          text-align: left;
          font-size: 13.5px;
          font-weight: 700;
          color: #334155;
          margin-bottom: 7px;
        }

        .email-wrap {
          width: 100%;
          height: 46px;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          padding: 0 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #ffffff;
        }
        .email-wrap:focus-within {
          border-color: #4ecb96;
          box-shadow: 0 0 0 3px rgba(78, 203, 150, 0.14);
        }

        .email-input {
          flex: 1;
          border: none;
          outline: none;
          font-size: 14.5px;
          color: #0f172a;
          background: transparent;
        }

        .email-domain {
          font-size: 14px;
          font-weight: 700;
          color: #475569;
          flex-shrink: 0;
        }

        .inline-row {
          width: 100%;
          display: flex;
          gap: 8px;
        }

        .input-field {
          width: 100%;
          height: 46px;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          padding: 0 14px;
          font-size: 14.5px;
          color: #0f172a;
          background: #ffffff;
        }
        .input-field:focus {
          outline: none;
          border-color: #4ecb96;
          box-shadow: 0 0 0 3px rgba(78, 203, 150, 0.14);
        }

        .send-btn {
          height: 46px;
          padding: 0 18px;
          border-radius: 10px;
          border: 1px solid #4ecb96;
          background: #f0fdf7;
          color: #059669;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          flex-shrink: 0;
        }
        .send-btn:hover {
          background: #dcfce7;
        }

        .submit-btn {
          margin-top: 8px;
          width: 100%;
          height: 48px;
          border: none;
          border-radius: 10px;
          background: #4ecb96;
          color: #ffffff;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
        }
        .submit-btn:hover {
          background: #3ab984;
        }

        .bottom-note {
          margin-top: 20px;
          font-size: 13.5px;
          color: #64748b;
          text-align: center;
        }

        .bottom-link {
          border: none;
          background: transparent;
          color: #059669;
          font-weight: 700;
          cursor: pointer;
          margin-left: 6px;
        }

        @media (max-width: 600px) {
          .signup-box {
            padding: 28px 20px;
          }
        }
      `}</style>

      <header className="top-bar">
        <div className="top-bar-inner">
          <div
            className="logo-group"
            onClick={() => onNavigate && onNavigate("main")}
          >
            <svg width="36" height="36" viewBox="0 0 72 72" fill="none">
              <rect
                x="8"
                y="15"
                width="48"
                height="45"
                rx="11"
                transform="rotate(-7 8 15)"
                fill="#4ecb96"
              />
              <rect
                x="14"
                y="25"
                width="37"
                height="28"
                rx="5"
                transform="rotate(-7 14 25)"
                fill="#ffffff"
              />
              <rect
                x="20"
                y="9"
                width="6"
                height="12"
                rx="3"
                transform="rotate(-7 20 9)"
                fill="#4ecb96"
              />
              <rect
                x="39"
                y="7"
                width="6"
                height="12"
                rx="3"
                transform="rotate(-7 39 7)"
                fill="#4ecb96"
              />
              <circle
                cx="54"
                cy="53"
                r="13"
                fill="#4ecb96"
                stroke="#ffffff"
                strokeWidth="3.2"
              />
              <path
                d="M49 53L52.5 56.5L59.5 49.5"
                stroke="#ffffff"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="logo-text">하루잇</span>
          </div>

          <button
            className="top-login-link"
            onClick={() => onNavigate && onNavigate("login")}
          >
            로그인
          </button>
        </div>
      </header>

      <main className="main-wrap">
        <div className="signup-box">
          <div className="box-header">
            <h1 className="box-title">회원가입</h1>
            <p className="box-sub">
              학교 이메일 인증 후 바로 시작할 수 있습니다.
            </p>
          </div>

          <form className="form-list" onSubmit={handleSubmit}>
            <div className="field-item">
              <label className="field-label">이메일</label>
              <div className="email-wrap">
                <input
                  type="text"
                  className="email-input"
                  placeholder="s00000"
                  value={emailId}
                  onChange={(e) => setEmailId(e.target.value)}
                />
                <span className="email-domain">@gsm.hs.kr</span>
              </div>
            </div>

            <div className="field-item">
              <label className="field-label">인증번호</label>
              <div className="inline-row">
                <input
                  type="text"
                  className="input-field"
                  placeholder="0000"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
                <button
                  type="button"
                  className="send-btn"
                  onClick={handleSendCode}
                >
                  {codeSent ? "재전송" : "전송"}
                </button>
              </div>
            </div>

            <div className="field-item">
              <label className="field-label">비밀번호</label>
              <input
                type="password"
                className="input-field"
                placeholder="비밀번호를 입력하세요"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="field-item">
              <label className="field-label">비밀번호 확인</label>
              <input
                type="password"
                className="input-field"
                placeholder="비밀번호를 한 번 더 입력하세요"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
              />
            </div>

            <div className="field-item">
              <label className="field-label">이름</label>
              <input
                type="text"
                className="input-field"
                placeholder="이름을 입력하세요"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <button type="submit" className="submit-btn">
              가입하기
            </button>
          </form>

          <div className="bottom-note">
            이미 계정이 있으신가요?
            <button
              type="button"
              className="bottom-link"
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
