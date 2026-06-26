import { useT } from "../../i18n.jsx";
import HealthStatusBadge from "./HealthStatusBadge.jsx";
import { fmtTime } from "./healthUi.jsx";

/** Tarjetas de conteo por estado. */
const COUNTS = [
  ["healthy", "health.count.healthy"],
  ["warning", "health.count.warning"],
  ["critical", "health.count.critical"],
  ["offline", "health.count.offline"],
];

/**
 * Resumen de salud de la plataforma (EPIC-08 · STORY-04): estado global +
 * conteos por estado. Solo presenta datos del backend; no calcula nada.
 */
export default function PlatformHealthSummary({ summary }) {
  const t = useT();
  const s = summary ?? {};
  return (
    <div className="health-summary">
      <div className="card health-overall">
        <div className="health-overall-main">
          <span className="health-overall-label">{t("health.overall")}</span>
          <HealthStatusBadge status={s.status ?? "Healthy"} />
        </div>
        <div className="health-overall-meta">
          <span className="muted small">{t("health.last_check")}: {fmtTime(s.lastCheck)}</span>
          <span className="muted small">{t("health.components_total")}: {s.components ?? 0}</span>
        </div>
      </div>
      <div className="health-counts">
        {COUNTS.map(([k, label]) => (
          <div key={k} className={`card health-kpi health-kpi-${k}`}>
            <b>{s[k] ?? 0}</b>
            <span>{t(label)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
