import { useT } from "../../i18n.jsx";

/** Piezas compartidas del módulo de Platform Activity (EPIC-07). */

export const CATEGORIES = ["Monitoring", "Scheduler", "Customer Health", "Findings", "Recommendations", "Work Queue", "Recovery", "System"];
export const STATUSES = ["Success", "Failed", "Info"];

const slug = (s) => String(s ?? "").toLowerCase().replace(/[^a-z]+/g, "-");
export const catKey = (c) => `act.cat.${slug(c)}`;
export const statusKey = (s) => `act.status.${slug(s)}`;
export const fmtTime = (iso) => (iso ? new Date(iso).toLocaleString() : "—");

export function CategoryBadge({ category }) {
  const t = useT();
  return <span className={`act-cat act-cat-${slug(category)}`}>{t(catKey(category))}</span>;
}

export function ActivityStatusBadge({ status }) {
  const t = useT();
  return <span className={`act-status act-status-${slug(status)}`}>{t(statusKey(status))}</span>;
}
