import { useT } from "../../i18n.jsx";

/**
 * Badge de estado de configuración (EPIC-09): Configured / Requires Review /
 * Incomplete. Indica preparación administrativa, no salud operativa. Pill
 * relleno con contraste AA en claro y oscuro.
 */
const keyOf = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, "_");
const clsOf = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, "-");

export default function ConfigurationStatusBadge({ status }) {
  const t = useT();
  return (
    <span className={`pcfg-badge pcfg-badge-${clsOf(status)}`}>
      <span className="pcfg-dot" aria-hidden="true" />
      {t(`pcfg.status.${keyOf(status)}`)}
    </span>
  );
}
