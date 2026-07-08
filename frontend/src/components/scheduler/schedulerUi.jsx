import { useT } from "../../i18n.jsx";

/**
 * Piezas de presentación compartidas del Scheduler Console (STORY-04):
 * badge de estado de ejecución y helpers de formato. Evita duplicación entre
 * la tabla de ejecuciones, el panel de detalle y la tarjeta de estado.
 */

export function fmtDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
}

export function fmtDuration(ms) {
  if (typeof ms !== "number") return "—";
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(ms < 10000 ? 2 : 1)} s`;
}

/** Badge de estado de una ejecución (completed/failed/running/pending/cancelled). */
export function ExecutionStatusBadge({ status }) {
  const t = useT();
  return <span className={`sc-badge sc-badge-${status}`}>{t(`sc.execstatus.${status}`)}</span>;
}
