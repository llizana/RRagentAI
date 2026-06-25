import { useT } from "../../i18n.jsx";
import { StatusBadge, ProgramActions, criteriaCount } from "./programUi.jsx";

/**
 * Tabla de Monitoring Programs (STORY-04). Vista de lista para pantallas
 * anchas; en pantallas estrechas el contenedor muestra tarjetas. Solo
 * presentación: las acciones se delegan al contenedor.
 */
export default function MonitoringProgramTable({ programs, onEdit, onToggleStatus, onDelete }) {
  const t = useT();
  return (
    <table className="mp-table">
      <thead>
        <tr>
          <th>{t("mp.col.name")}</th>
          <th>{t("mp.col.status")}</th>
          <th>{t("mp.col.frequency")}</th>
          <th>{t("mp.col.priority")}</th>
          <th>{t("mp.col.criteria")}</th>
          <th className="mp-col-actions">{t("mp.col.actions")}</th>
        </tr>
      </thead>
      <tbody>
        {programs.map((p) => (
          <tr key={p.id}>
            <td>
              <strong>{p.name}</strong>
              {p.description && <div className="muted small">{p.description}</div>}
            </td>
            <td><StatusBadge status={p.status} /></td>
            <td>{t(`mp.freq.${p.evaluationFrequency}`)}</td>
            <td>{t(`mp.priority.${p.priority}`)}</td>
            <td>{t("mp.criteria_count", { n: criteriaCount(p) })}</td>
            <td className="mp-col-actions">
              <ProgramActions program={p} onEdit={onEdit} onToggleStatus={onToggleStatus} onDelete={onDelete} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
