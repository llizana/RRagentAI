import { useT } from "../../i18n.jsx";
import { fmtDateTime } from "./schedulerUi.jsx";

/**
 * Tarjeta de estado del Scheduler (STORY-04). Solo presentación.
 * `lastSuccessful` se deriva del historial en el contenedor (no es lógica de
 * scheduling).
 */
export default function SchedulerStatusCard({ status, lastSuccessful }) {
  const t = useT();
  const running = !!status?.running;
  return (
    <article className="sc-status card">
      <div className="sc-status-head">
        <h3>{t("sc.status.title")}</h3>
        <span className={`sc-run-badge ${running ? "on" : "off"}`}>
          {t(running ? "sc.status.running" : "sc.status.stopped")}
        </span>
      </div>
      <dl className="sc-status-meta">
        <div><dt>{t("sc.status.since")}</dt><dd>{fmtDateTime(status?.runningSince)}</dd></div>
        <div><dt>{t("sc.status.next")}</dt><dd>{fmtDateTime(status?.nextExecution)}</dd></div>
        <div><dt>{t("sc.status.active_programs")}</dt><dd>{status?.activePrograms ?? 0}</dd></div>
        <div><dt>{t("sc.status.last_success")}</dt><dd>{lastSuccessful ? fmtDateTime(lastSuccessful) : t("sc.status.none")}</dd></div>
      </dl>
    </article>
  );
}
