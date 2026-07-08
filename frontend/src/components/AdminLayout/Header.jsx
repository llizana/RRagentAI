import { useLang } from "../../i18n.jsx";

export default function Header({ theme, onToggleTheme, user, onLogout }) {
  const { t, lang, setLang } = useLang();
  return (
    <header className="opsc-header">
      <div className="opsc-header-brand">
        <img src="/logo.png" className="ws-brand-logo" alt="Sales Force IA" />
        <div className="ws-brand-text">
          <strong>{t("ops.title")}</strong>
          <span className="muted small">{t("ops.subtitle")}</span>
        </div>
      </div>
      <div className="opsc-header-tools">
        <button className="icon-btn lang-btn" onClick={() => setLang(lang === "es" ? "en" : "es")} title={t("top.language")} aria-label={t("top.language")}>
          {lang === "es" ? "EN" : "ES"}
        </button>
        <button className="icon-btn" onClick={onToggleTheme} title={t("top.theme")} aria-label={t("top.theme")}>
          {theme === "dark" ? (
            <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3" /><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" /></svg>
          ) : (
            <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M6.2 1.6A6.4 6.4 0 1 0 14.4 9.8 5 5 0 0 1 6.2 1.6Z" /></svg>
          )}
        </button>
        <button className="avatar-chip" onClick={onLogout} title={t("top.logout")} aria-label={t("top.logout")}>
          {(user?.[0] ?? "?").toUpperCase()}
        </button>
      </div>
    </header>
  );
}
