import { useT } from "../../i18n.jsx";
import { ExecutionStatusBadge, fmtDateTime, fmtDuration } from "./schedulerUi.jsx";

/**
 * Panel de detalle (solo lectura) de una ejecución (STORY-04).
 * Se muestra a la derecha de la tabla; vacío hasta seleccionar una fila.
 */
export default function ExecutionDetailsPanel({ execution }) {
  const t = useT();
  if (!execution) {
    return (
      <aside className="sc-details card">
        <h3>{t("sc.details.title")}</h3>
        <p className="muted">{t("sc.details.empty")}</p>
      </aside>
    );
  }
  const e = execution;
  return (
    <aside className="sc-details card">
      <h3>{t("sc.details.title")}</h3>
      <dl className="sc-details-list">
        <div><dt>{t("sc.details.id")}</dt><dd className="sc-mono">{e.id}</dd></div>
        <div><dt>{t("sc.details.program")}</dt><dd>{e.programName ?? "—"}</dd></div>
        <div><dt>{t("sc.details.trigger")}</dt><dd>{t(`sc.trigger.${e.trigger}`)}</dd></div>
        <div><dt>{t("sc.details.start")}</dt><dd>{fmtDateTime(e.startTime)}</dd></div>
        <div><dt>{t("sc.details.end")}</dt><dd>{fmtDateTime(e.endTime)}</dd></div>
        <div><dt>{t("sc.details.duration")}</dt><dd>{fmtDuration(e.durationMs)}</dd></div>
        <div><dt>{t("sc.details.status")}</dt><dd><ExecutionStatusBadge status={e.status} /></dd></div>
        <div><dt>{t("sc.details.evaluated")}</dt><dd>{e.customersEvaluated ?? 0} · {e.customersUpdated ?? 0}</dd></div>
        {e.error && <div className="sc-details-error"><dt>{t("sc.details.error")}</dt><dd>{e.error}</dd></div>}
      </dl>
    </aside>
  );
}
