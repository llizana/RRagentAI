import { useT } from "../../i18n.jsx";
import { fmtTime } from "./activityUi.jsx";

/** Widget de fallos recientes (EPIC-07 · STORY-04). */
export default function RecentFailuresWidget({ failures }) {
  const t = useT();
  const items = failures ?? [];
  return (
    <section className="card act-widget">
      <h3>{t("act.dash.failures")}</h3>
      {items.length === 0 ? (
        <p className="muted small act-no-failures">{t("act.dash.no_failures")}</p>
      ) : (
        <ul className="act-widget-list">
          {items.map((f) => (
            <li key={f.id} className="act-failure">
              <span className="act-time muted small">{fmtTime(f.timestamp)}</span>
              <span className="muted small">{f.source ?? "—"}</span>
              <span className="act-failure-msg">{f.description || f.event}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
