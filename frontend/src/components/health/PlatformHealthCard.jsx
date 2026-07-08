import { useT } from "../../i18n.jsx";
import HealthStatusBadge from "./HealthStatusBadge.jsx";
import { compNameKey, fmtTime } from "./healthUi.jsx";

/**
 * Tarjeta de salud de un componente (EPIC-08 · STORY-01). Clicable: al
 * seleccionarla abre el detalle. Solo lectura.
 */
export default function PlatformHealthCard({ component, selected, onSelect }) {
  const t = useT();
  const c = component;
  return (
    <button
      type="button"
      className={`card health-card${selected ? " active" : ""}`}
      aria-pressed={selected}
      onClick={() => onSelect?.(c.id)}
    >
      <div className="health-card-top">
        <span className="health-card-name">{t(compNameKey(c.id))}</span>
        <HealthStatusBadge status={c.status} />
      </div>
      <div className="health-card-meta">
        <span className="muted small">v{c.version}</span>
        <span className="muted small">{fmtTime(c.lastCheck)}</span>
      </div>
    </button>
  );
}
