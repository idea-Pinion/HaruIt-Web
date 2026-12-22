import React, { useEffect, useRef, useState } from "react";
import { login } from "./api/auth";
import { getSavedTheme, THEME_CHANGE_EVENT } from "./theme";

function persistAuthSession(response) {
  const payload = response?.data ?? response;
  if (!payload || typeof payload !== "object") return;

  try {
    const token = payload.token || payload.accessToken || payload.jwt;
    if (token) {
      localStorage.setItem("accessToken", token);
      localStorage.setItem("token", token);
    }
    if (payload.refreshToken) {
      localStorage.setItem("refreshToken", payload.refreshToken);
    }
    if (payload.user) {
      localStorage.setItem("user", JSON.stringify(payload.user));
    }
    localStorage.setItem("haruit_auth_session", JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export default function LoginPage({
  onNavigate,
  onLoginSuccess,
  theme: propTheme,
}) {
  const [theme, setTheme] = useState(() => propTheme || getSavedTheme());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  useEffect(() => {
    if (propTheme === "dark" || propTheme === "light") {
      setTheme(propTheme);
    }
  }, [propTheme]);

  useEffect(() => {
    const syncTheme = (event) => {
      const next = event?.detail;
      if (next === "dark" || next === "light") {
        setTheme(next);
      } else {
        setTheme(getSavedTheme());
      }
    };

    window.addEventListener(THEME_CHANGE_EVENT, syncTheme);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, syncTheme);
  }, []);

  useEffect(() => {
    const clearAutofill = () => {
      if (
        emailInputRef.current &&
        emailInputRef.current.value === "test@haruit.dev"
      ) {
        emailInputRef.current.value = "";
      }
      if (
        passwordInputRef.current &&
        passwordInputRef.current.value === "1234!"
      ) {
        passwordInputRef.current.value = "";
      }
      setEmail("");
      setPassword("");
    };

    clearAutofill();
    const timer = window.setTimeout(clearAutofill, 80);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setErrorMessage("이메일과 비밀번호를 모두 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await login({
        email: trimmedEmail,
        password,
      });

      persistAuthSession(response);

      if (typeof onLoginSuccess === "function") {
        onLoginSuccess();
      } else if (typeof onNavigate === "function") {
        onNavigate("record");
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "로그인에 실패했습니다. 입력 정보를 다시 확인해 주세요.";
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`login-shell ${theme === "dark" ? "is-dark" : ""}`}
      data-theme={theme}
    >
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');

        html, body, #root {
          margin: 0 !important;
          padding: 0 !important;
          width: 100% !important;
          height: 100% !important;
          overflow: hidden !important;
        }

        .login-shell,
        .login-shell *,
        .login-shell *::before,
        .login-shell *::after {
          box-sizing: border-box;
          font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
        }

        .login-shell {
          position: fixed;
          inset: 0;
          width: 100%;
          height: 100%;
          margin: 0;
          padding: 0;
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 0;
          border: none;
          outline: none;
          background: #f8fafc;
          color: #0f172a;
          overflow-y: auto;
          overflow-x: hidden;
        }

        .login-visual {
          min-width: 0;
          min-height: 100%;
          border: none;
          background: linear-gradient(155deg, #e7f9f1 0%, #d4f3e5 55%, #f2fcf7 100%);
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 64px 48px;
          text-align: center;
        }

        .visual-copy-title {
          font-size: 36px;
          font-weight: 800;
          line-height: 1.34;
          letter-spacing: -0.7px;
          color: #0f172a;
          margin: 0 0 16px;
          max-width: 440px;
        }

        .visual-copy-desc {
          font-size: 16px;
          line-height: 1.65;
          color: #475569;
          margin: 0;
          max-width: 400px;
        }

        .login-pane {
          min-width: 0;
          min-height: 100%;
          border: none;
          background: #f8fafc;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 56px 40px;
        }

        .login-form-wrap {
          width: 100%;
          max-width: 420px;
        }

        .brand-title {
          font-size: 20px;
          font-weight: 800;
          color: #2ea879;
          letter-spacing: -0.4px;
          text-align: center;
          margin: 0 0 12px;
        }

        .login-heading {
          font-size: 34px;
          font-weight: 800;
          color: #0f172a;
          margin: 0 0 8px;
          letter-spacing: -0.7px;
          text-align: center;
        }

        .login-sub {
          font-size: 14.5px;
          color: #64748b;
          margin: 0 0 34px;
          text-align: center;
        }

        .field-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 20px;
          text-align: left;
        }

        .field-label {
          font-size: 14px;
          font-weight: 700;
          color: #1e293b;
        }

        .field-input {
          width: 100%;
          height: 54px;
          padding: 0 18px;
          border-radius: 14px;
          border: 1.5px solid #dbe3ef;
          background: #eef3fa;
          color: #0f172a;
          font-size: 15.5px;
          outline: none;
          transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
        }

        .field-input:focus {
          background: #ffffff;
          border-color: #4ecb96;
          box-shadow: 0 0 0 3px rgba(78, 203, 150, 0.22);
        }

        .password-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .password-wrap .field-input {
          padding-right: 64px;
        }

        .toggle-pw-btn {
          position: absolute;
          right: 16px;
          border: none;
          background: transparent;
          color: #475569;
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          padding: 4px 6px;
        }

        .error-banner {
          margin-bottom: 16px;
          padding: 11px 14px;
          border-radius: 12px;
          background: #fff1f2;
          border: 1px solid #fecdd3;
          color: #be123c;
          font-size: 13px;
          font-weight: 600;
          text-align: left;
        }

        .submit-btn {
          width: 100%;
          height: 54px;
          border: none;
          border-radius: 14px;
          background: #4ecb96;
          color: #07291c;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          margin-top: 8px;
          transition: background-color 0.15s ease, opacity 0.15s ease;
        }

        .submit-btn:hover:not(:disabled) {
          background: #3bb884;
        }

        .submit-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .signup-hint {
          margin-top: 24px;
          text-align: center;
          font-size: 14px;
          color: #64748b;
        }

        .signup-link {
          border: none;
          background: transparent;
          color: #2ea879;
          font-weight: 700;
          font-size: 14px;
          cursor: pointer;
          padding: 0 2px;
        }

        .login-shell.is-dark,
        html[data-theme="dark"] .login-shell {
          background: #0b1120;
          color: #f1f5f9;
        }

        .login-shell.is-dark .login-visual,
        html[data-theme="dark"] .login-visual {
          background: linear-gradient(155deg, #153e32 0%, #0b1120 100%);
        }

        .login-shell.is-dark .visual-copy-title,
        html[data-theme="dark"] .visual-copy-title,
        .login-shell.is-dark .login-heading,
        html[data-theme="dark"] .login-heading {
          color: #f8fafc;
        }

        .login-shell.is-dark .visual-copy-desc,
        html[data-theme="dark"] .visual-copy-desc,
        .login-shell.is-dark .login-sub,
        html[data-theme="dark"] .login-sub,
        .login-shell.is-dark .signup-hint,
        html[data-theme="dark"] .signup-hint {
          color: #94a3b8;
        }

        .login-shell.is-dark .login-pane,
        html[data-theme="dark"] .login-pane {
          background: #0b1120;
        }

        .login-shell.is-dark .field-label,
        html[data-theme="dark"] .field-label {
          color: #cbd5e1;
        }

        .login-shell.is-dark .field-input,
        html[data-theme="dark"] .field-input {
          background: #131c31;
          border-color: #334155;
          color: #f8fafc;
        }

        .login-shell.is-dark .toggle-pw-btn,
        html[data-theme="dark"] .toggle-pw-btn {
          color: #94a3b8;
        }

        @media (max-width: 900px) {
          .login-shell {
            grid-template-columns: minmax(0, 1fr);
          }
          .login-visual {
            min-height: auto;
            padding: 40px 24px;
          }
          .login-pane {
            min-height: auto;
            padding: 40px 24px 56px;
          }
        }
      `}</style>

      <section className="login-visual">
        <h2 className="visual-copy-title">
          매일의 기분과 시간을
          <br />
          차곡차곡 기록하는 공간
        </h2>
        <p className="visual-copy-desc">
          복잡한 일기 대신 색깔로 오늘의 감정을 남기고, 집중 시간과 회고를 한
          화면에서 관리해 보세요.
        </p>
      </section>

      <section className="login-pane">
        <div className="login-form-wrap">
          <div className="brand-title">하루잇</div>

          <h1 className="login-heading">다시 오신 걸 환영해요</h1>
          <p className="login-sub">
            계정에 로그인하고 오늘의 기록을 이어가세요.
          </p>

          <form onSubmit={handleSubmit} autoComplete="off" noValidate>
            <div className="field-group">
              <label className="field-label" htmlFor="login-email">
                이메일
              </label>
              <input
                ref={emailInputRef}
                id="login-email"
                name="haruit_login_email"
                type="email"
                className="field-input"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="off"
                required
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="login-password">
                비밀번호
              </label>
              <div className="password-wrap">
                <input
                  ref={passwordInputRef}
                  id="login-password"
                  name="haruit_login_password"
                  type={showPassword ? "text" : "password"}
                  className="field-input"
                  placeholder="비밀번호를 입력하세요"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="one-time-code"
                  required
                />
                <button
                  type="button"
                  className="toggle-pw-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "숨김" : "표시"}
                </button>
              </div>
            </div>

            {errorMessage && <div className="error-banner">{errorMessage}</div>}

            <button
              type="submit"
              className="submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? "로그인 중..." : "로그인"}
            </button>
          </form>

          <p className="signup-hint">
            처음 쓰신가요?{" "}
            <button
              type="button"
              className="signup-link"
              onClick={() => {
                if (typeof onNavigate === "function") {
                  onNavigate("signup");
                }
              }}
            >
              회원가입
            </button>
          </p>
        </div>
      </section>
    </div>
  );
}
