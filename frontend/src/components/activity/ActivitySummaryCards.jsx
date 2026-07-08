import { useT } from "../../i18n.jsx";
import { ActivityStatusBadge, fmtTime } from "./activityUi.jsx";

/** Tarjetas resumen del dashboard de actividad (EPIC-07 · STORY-04). */
export default function ActivitySummaryCards({ summary }) {
  const t = useT();
  const s = summary ?? {};
  const last = s.lastScheduler;
  return (
    <div className="act-cards">
      <div className="card act-kpi"><b>{s.today ?? 0}</b><span>{t("act.dash.today")}</span></div>
      <div className="card act-kpi"><b className={s.failed ? "accent-red" : ""}>{s.failed ?? 0}</b><span>{t("act.dash.failed")}</span></div>
      <div className="card act-kpi"><b>{s.activeComponents ?? 0}</b><span>{t("act.dash.components")}</span></div>
      <div className="card act-kpi act-kpi-wide">
        <span>{t("act.dash.last_scheduler")}</span>
        {last ? <><b className="act-kpi-time">{fmtTime(last.timestamp)}</b><ActivityStatusBadge status={last.status} /></> : <b>—</b>}
      </div>
    </div>
  );
}
