import { useT } from "../../i18n.jsx";
import { CategoryBadge, ActivityStatusBadge, fmtTime } from "./activityUi.jsx";

/** Panel de detalle (solo lectura) de una actividad (EPIC-07 · STORY-01). */
export default function ActivityDetailsPanel({ activity }) {
  const t = useT();
  if (!activity) {
    return (
      <aside className="act-details card">
        <h3>{t("act.details")}</h3>
        <p className="muted small">{t("act.details_empty")}</p>
      </aside>
    );
  }
  const a = activity;
  return (
    <aside className="act-details card">
      <h3>{t("act.details")}</h3>
      <div className="act-details-head">
        <CategoryBadge category={a.category} />
        <ActivityStatusBadge status={a.status} />
      </div>
      <dl className="sc-details-list">
        <div><dt>{t("act.d.event")}</dt><dd>{a.event}</dd></div>
        {a.description && <div><dt>{t("act.d.description")}</dt><dd>{a.description}</dd></div>}
        <div><dt>{t("act.d.time")}</dt><dd>{fmtTime(a.timestamp)}</dd></div>
        <div><dt>{t("act.d.component")}</dt><dd>{a.source ?? "—"}</dd></div>
        {a.customerName && <div><dt>{t("act.d.customer")}</dt><dd>{a.customerName}</dd></div>}
        <div><dt>{t("act.d.id")}</dt><dd className="sc-mono">{a.id}</dd></div>
      </dl>
    </aside>
  );
}
