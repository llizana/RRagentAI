import { useT } from "../../i18n.jsx";
import { StatusBadge, ProgramActions, criteriaCount } from "./programUi.jsx";

/**
 * Tarjeta de un Monitoring Program (STORY-04). Representación para pantallas
 * estrechas (el contenedor alterna tabla/tarjetas por CSS). Solo presentación.
 */
export default function MonitoringProgramCard({ program, onEdit, onToggleStatus, onDelete }) {
  const t = useT();
  return (
    <article className="mp-card card">
      <div className="mp-card-head">
        <strong>{program.name}</strong>
        <StatusBadge status={program.status} />
      </div>
      {program.description && <p className="mp-card-desc muted">{program.description}</p>}
      <dl className="mp-card-meta">
        <div><dt>{t("mp.col.frequency")}</dt><dd>{t(`mp.freq.${program.evaluationFrequency}`)}</dd></div>
        <div><dt>{t("mp.col.priority")}</dt><dd>{t(`mp.priority.${program.priority}`)}</dd></div>
        <div><dt>{t("mp.col.criteria")}</dt><dd>{t("mp.criteria_count", { n: criteriaCount(program) })}</dd></div>
      </dl>
      <div className="mp-card-foot">
        <ProgramActions program={program} onEdit={onEdit} onToggleStatus={onToggleStatus} onDelete={onDelete} />
      </div>
    </article>
  );
}
