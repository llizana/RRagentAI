import { useT } from "../../i18n.jsx";
import { CATEGORIES, STATUSES, catKey, statusKey } from "./activityUi.jsx";

/** Filtros y búsqueda del feed de actividad (EPIC-07 · STORY-01). */
export default function ActivityFilters({ category, status, search, onCategory, onStatus, onSearch }) {
  const t = useT();
  return (
    <div className="act-filters">
      <div className="wq-search">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
        <input type="search" placeholder={t("act.search")} value={search} onChange={(e) => onSearch(e.target.value)} aria-label={t("act.search")} />
      </div>
      <select value={category} onChange={(e) => onCategory(e.target.value)} aria-label={t("act.f.category")}>
        <option value="">{t("act.f.all_categories")}</option>
        {CATEGORIES.map((c) => <option key={c} value={c}>{t(catKey(c))}</option>)}
      </select>
      <select value={status} onChange={(e) => onStatus(e.target.value)} aria-label={t("act.f.status")}>
        <option value="">{t("act.f.all_statuses")}</option>
        {STATUSES.map((s) => <option key={s} value={s}>{t(statusKey(s))}</option>)}
      </select>
    </div>
  );
}
