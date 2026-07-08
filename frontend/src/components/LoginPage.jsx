import { useState } from "react";
import { useT } from "../i18n.jsx";

export default function LoginPage({ onLogin }) {
  const t = useT();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");

  function submit(e) {
    e.preventDefault();
    const value = name.trim();
    if (!value || !password) return;
    if (password.length < 3) {
      setError(t("login.error_password"));
      return;
    }
    setError("");
    onLogin(`${value}@bubu.ai`, isAdmin);
  }

  return (
    <div className="login-split">
      <div className="login-split-wrapper">
      {/* Left — brand panel */}
      <div className="login-split-brand">
        <div className="login-brand-content">
          <img src="/logo.png" className="login-brand-logo" alt="Sales Force IA" />
          <div className="login-brand-divider" />
          <span className="login-brand-name">Sales Force IA</span>
        </div>
      </div>

      {/* Right — form panel */}
      <div className="login-split-form">
        <form className="login-form-inner" onSubmit={submit}>
          <div className="login-form-header">
            <h1 className="login-brand">BUBU</h1>
            <p className="login-sub muted">{t("login.subtitle")}</p>
          </div>

          <label className="login-field">
            <span>{t("login.email_label")}</span>
            <div className="login-email-input">
              <input
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(""); }}
                placeholder={t("login.email_placeholder")}
                autoComplete="off"
                autoFocus
              />
              <span className="login-email-suffix">@bubu.ai</span>
            </div>
          </label>

          <label className="login-field">
            <span>{t("login.password_label")}</span>
            <div className="login-pwd-input">
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                placeholder={t("login.password_placeholder")}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="login-pwd-toggle"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? t("login.pwd_hide") : t("login.pwd_show")}
              >
                {showPwd ? (
                  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 8s2.5-4.5 6-4.5S14 8 14 8s-2.5 4.5-6 4.5S2 8 2 8Z"/>
                    <circle cx="8" cy="8" r="1.8"/>
                    <path d="M3 3l10 10"/>
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 8s2.5-4.5 6-4.5S14 8 14 8s-2.5 4.5-6 4.5S2 8 2 8Z"/>
                    <circle cx="8" cy="8" r="1.8"/>
                  </svg>
                )}
              </button>
            </div>
            {error && <span className="login-error" role="alert">{error}</span>}
          </label>

          <label className="login-admin-toggle">
            <input type="checkbox" checked={isAdmin} onChange={(e) => setIsAdmin(e.target.checked)} />
            <span className="login-admin-toggle-text">
              <strong>{t("login.admin_check_label")}</strong>
            </span>
          </label>

          <button type="submit" className="primary login-btn" disabled={!name.trim() || !password}>
            {t("login.submit")}
          </button>

          <p className="login-foot muted small">{t("login.foot")}</p>
        </form>
      </div>
      </div>
    </div>
  );
}
