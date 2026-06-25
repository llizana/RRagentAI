import { useT } from "../../i18n.jsx";
import { StatusBadge } from "../monitoring/programUi.jsx";
import { fmtDateTime } from "./schedulerUi.jsx";

/**
 * Tabla de Monitoring Programs activos con acción "Ejecutar ahora" (STORY-04).
 * Reutiliza el badge de estado de programa (programUi) y el estilo mp-table.
 * `lastByProgram` mapea programId → última ejecución (derivada en el contenedor).
 */
export default function ProgramExecutionTable({ programs, lastByProgram, runningId, onRunNow }) {
  const t = useT();
  if (!programs.length) return <p className="muted">{t("sc.programs.empty")}</p>;
  return (
    <table className="mp-table">
      <thead>
        <tr>
          <th>{t("mp.col.name")}</th>
          <th>{t("mp.col.status")}</th>
          <th>{t("mp.col.frequency")}</th>
          <th>{t("sc.programs.col_last")}</th>
          <th className="mp-col-actions">{t("mp.col.actions")}</th>
        </tr>
      </thead>
      <tbody>
        {programs.map((p) => (
          <tr key={p.id}>
            <td><strong>{p.name}</strong></td>
            <td><StatusBadge status={p.status} /></td>
            <td>{t(`mp.freq.${p.evaluationFrequency}`)}</td>
            <td>{fmtDateTime(lastByProgram[p.id]?.startTime)}</td>
            <td className="mp-col-actions">
              <button className="ghost-btn sm" onClick={() => onRunNow(p.id)} disabled={runningId === p.id}>
                {t(runningId === p.id ? "sc.programs.running" : "sc.programs.run")}
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
