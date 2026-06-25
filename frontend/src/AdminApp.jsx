import { useEffect, useState } from "react";
import AdminWindow from "./workspace/AdminWindow.jsx";
import DetalleWindow from "./workspace/DetalleWindow.jsx";
import DataWindow from "./workspace/DataWindow.jsx";
import { useLang } from "./i18n.jsx";

export default function AdminApp({ onBackToUser, currentUser }) {
  const { t, lang, setLang } = useLang();
  const [authed, setAuthed] = useState(() => sessionStorage.getItem("sf_admin") === "1");
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("bubu_theme") || "dark");
  const [detail, setDetail] = useState(null);
  const [dataView, setDataView] = useState(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("bubu_theme", theme);
  }, [theme]);

  function submit(e) {
    e.preventDefault();
    if (user.trim().toLowerCase() === "admin" && password === "123") {
      sessionStorage.setItem("sf_admin", "1");
      setAuthed(true);
      setError(false);
      return;
    }
    setError(true);
  }

  function exitAdmin() {
    sessionStorage.removeItem("sf_admin");
    setAuthed(false);
    setUser("");
    setPassword("");
    setError(false);
    setDetail(null);
    setDataView(null);
    onBackToUser();
  }

  function openDetalle(id, name) {
    setDataView(null);
    setDetail({ id, name });
  }

  function openPanel(type, props) {
    if (type !== "data") return;
    setDataView({ id: props.id, view: props.view, title: props.title });
  }

  if (!authed) {
    return (
      <div className="admin-login">
        <div className="admin-login-topbar">
          <div className="admin-login-brandline">
            <img src="/logo.png" alt="Sales Force IA" className="admin-login-logo" />
            <div>
              <strong>{t("admin.title")}</strong>
              <div className="muted small">{t("admin.login.sub")}</div>
            </div>
          </div>
          <div className="admin-login-tools">
            <button className="icon-btn lang-btn" onClick={() => setLang(lang === "es" ? "en" : "es")} title={t("top.language")}>
              {lang === "es" ? "EN" : "ES"}
            </button>
            <button className="icon-btn" onClick={() => setTheme((th) => (th === "dark" ? "light" : "dark"))} title={t("top.theme")} aria-label={t("top.theme")}>
              {theme === "dark" ? (
                <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><circle cx="8" cy="8" r="3" /><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" /></svg>
              ) : (
                <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor"><path d="M6.2 1.6A6.4 6.4 0 1 0 14.4 9.8 5 5 0 0 1 6.2 1.6Z" /></svg>
              )}
            </button>
          </div>
        </div>

        <form onSubmit={submit} className="admin-login-card">
          <div className="admin-login-lock">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2 4 5v6c0 5 3.5 8 8 11 4.5-3 8-6 8-11V5l-8-3Z" /><path d="M9 12l2 2 4-4" /></svg>
          </div>
          <div className="admin-login-copy">
            <h1>{t("admin.login.title")}</h1>
            <p className="muted">{t("admin.login.desc", { user: currentUser || "user" })}</p>
          </div>
          <label className="admin-login-field">
            <span>{t("admin.login.user_label")}</span>
            <input
              placeholder={t("admin.login.user")}
              value={user}
              onChange={(e) => { setUser(e.target.value); setError(false); }}
              autoFocus
            />
          </label>
          <label className="admin-login-field">
            <span>{t("admin.login.pass_label")}</span>
            <input
              type="password"
              placeholder={t("admin.login.pass")}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(false); }}
            />
          </label>
          {error && <div className="error sm">{t("admin.login.error")}</div>}
          <div className="admin-login-actions">
            <button className="ghost-btn" type="button" onClick={onBackToUser}>{t("admin.login.back")}</button>
            <button className="primary" type="submit">{t("admin.login.enter")}</button>
          </div>
          <p className="muted small admin-login-hint">{t("admin.login.hint")}</p>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-shell-topbar">
        <div className="admin-shell-brand">
          <img src="/logo.png" className="ws-brand-logo" alt="Sales Force IA" />
          <div className="ws-brand-text">
            <strong>{t("admin.title")}</strong>
            <span className="muted small">{t("admin.shell.subtitle")}</span>
          </div>
        </div>
        <div className="admin-shell-tools">
          <button className="icon-btn lang-btn" onClick={() => setLang(lang === "es" ? "en" : "es")} title={t("top.language")}>
            {lang === "es" ? "EN" : "ES"}
          </button>
          <button className="icon-btn" onClick={() => setTheme((th) => (th === "dark" ? "light" : "dark"))} title={t("top.theme")} aria-label={t("top.theme")}>
            {theme === "dark" ? (
              <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><circle cx="8" cy="8" r="3" /><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" /></svg>
            ) : (
              <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor"><path d="M6.2 1.6A6.4 6.4 0 1 0 14.4 9.8 5 5 0 0 1 6.2 1.6Z" /></svg>
            )}
          </button>
          <button className="ghost-btn" onClick={exitAdmin}>{t("admin.shell.exit")}</button>
        </div>
      </header>

      <main className="admin-shell-main">
        <section className={`admin-shell-panel${detail ? " has-detail" : ""}`}>
          <div className="admin-shell-admin">
            <AdminWindow onOpenDetalle={openDetalle} onClaim={() => {}} />
          </div>
          {detail && (
            <div className="admin-shell-detail">
              <div className="admin-shell-detail-head">
                <div>
                  <strong>{detail.name}</strong>
                  <div className="muted small">{t("detail.title")}</div>
                </div>
                <button className="ghost-btn" onClick={() => { setDetail(null); setDataView(null); }}>{t("win.close")}</button>
              </div>
              <div className="admin-shell-detail-body">
                {dataView
                  ? <DataWindow id={dataView.id} view={dataView.view} />
                  : <DetalleWindow id={detail.id} onOpen={openPanel} />}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
