import { useT } from "../../i18n.jsx";
import { statusKey, statusSlug } from "./healthUi.jsx";

/**
 * Badge de estado operativo (EPIC-08). Pill relleno con punto + etiqueta; los
 * colores van por clase para contraste AA en tema claro y oscuro.
 */
export default function HealthStatusBadge({ status }) {
  const t = useT();
  return (
    <span className={`health-badge health-badge-${statusSlug(status)}`}>
      <span className="health-dot" aria-hidden="true" />
      {t(statusKey(status))}
    </span>
  );
}
