import { useT } from "../../i18n.jsx";
import { CategoryBadge, ActivityStatusBadge, fmtTime } from "./activityUi.jsx";

/** Widget de actividad reciente (EPIC-07 · STORY-04). Al seleccionar, abre el detalle. */
export default function RecentActivityWidget({ activities, onOpen }) {
  const t = useT();
  return (
    <section className="card act-widget">
      <h3>{t("act.dash.recent")}</h3>
      {activities.length === 0 && <p className="muted small">{t("act.empty")}</p>}
      <ul className="act-widget-list">
        {activities.slice(0, 8).map((a) => (
          <li key={a.id} className="act-widget-row" onClick={() => onOpen?.(a.id)} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") onOpen?.(a.id); }}>
            <span className="act-time muted small">{fmtTime(a.timestamp)}</span>
            <CategoryBadge category={a.category} />
            <span className="act-widget-event">{a.event}</span>
            <ActivityStatusBadge status={a.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}
