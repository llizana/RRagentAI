import { useT } from "../../i18n.jsx";

/**
 * Controles del Scheduler (STORY-04): iniciar / detener / refrescar.
 * Solo dispara callbacks que consumen la API; sin lógica de scheduling.
 */
export default function SchedulerControls({ running, busy, onStart, onStop, onRefresh }) {
  const t = useT();
  return (
    <article className="sc-controls card">
      <h3>{t("sc.controls.title")}</h3>
      <div className="sc-controls-btns">
        <button className="primary sm" onClick={onStart} disabled={busy || running}>{t("sc.controls.start")}</button>
        <button className="danger-btn sm" onClick={onStop} disabled={busy || !running}>{t("sc.controls.stop")}</button>
        <button className="ghost-btn sm" onClick={onRefresh} disabled={busy}>{t("sc.controls.refresh")}</button>
      </div>
    </article>
  );
}
