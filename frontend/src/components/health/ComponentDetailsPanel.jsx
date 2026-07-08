import { useT } from "../../i18n.jsx";
import HealthStatusBadge from "./HealthStatusBadge.jsx";
import { compNameKey, fmtTime } from "./healthUi.jsx";

/**
 * Panel de detalle de un componente (EPIC-08 · STORY-01). Solo lectura: estado,
 * descripción, versión y últimos checks. Vacío hasta seleccionar un componente.
 */
export default function ComponentDetailsPanel({ component }) {
  const t = useT();
  if (!component) {
    return (
      <aside className="card health-details health-details-empty">
        <p className="muted small">{t("health.select_hint")}</p>
      </aside>
    );
  }
  const c = component;
  return (
    <aside className="card health-details">
      <div className="health-details-head">
        <h3>{t(compNameKey(c.id))}</h3>
        <HealthStatusBadge status={c.status} />
      </div>
      <p className="health-details-desc">{c.description}</p>
      <dl className="health-details-dl">
        <div><dt>{t("health.version")}</dt><dd>{c.version}</dd></div>
        <div><dt>{t("health.last_success")}</dt><dd>{fmtTime(c.lastSuccessfulCheck)}</dd></div>
        <div><dt>{t("health.last_failure")}</dt><dd>{fmtTime(c.lastFailedCheck)}</dd></div>
      </dl>
    </aside>
  );
}
