import { useT } from "../../i18n.jsx";
import { ExecutionStatusBadge, fmtDateTime, fmtDuration } from "./schedulerUi.jsx";

/**
 * Tabla de ejecuciones recientes (STORY-04). Al seleccionar una fila, el
 * contenedor abre el panel de detalle. Solo presentación.
 */
export default function ExecutionHistoryTable({ executions, selectedId, onSelect }) {
  const t = useT();
  if (!executions.length) return <p className="muted">{t("sc.exec.empty")}</p>;
  return (
    <table className="mp-table sc-exec-table">
      <thead>
        <tr>
          <th>{t("sc.exec.col.time")}</th>
          <th>{t("sc.exec.col.program")}</th>
          <th>{t("sc.exec.col.duration")}</th>
          <th>{t("sc.exec.col.evaluated")}</th>
          <th>{t("sc.exec.col.status")}</th>
        </tr>
      </thead>
      <tbody>
        {executions.map((e) => (
          <tr
            key={e.id}
            className={`sc-exec-row${selectedId === e.id ? " selected" : ""}`}
            onClick={() => onSelect(e.id)}
            tabIndex={0}
            onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onSelect(e.id); } }}
            aria-selected={selectedId === e.id}
          >
            <td>{fmtDateTime(e.startTime)}</td>
            <td>{e.programName ?? "—"}</td>
            <td>{fmtDuration(e.durationMs)}</td>
            <td>{e.customersEvaluated ?? 0}</td>
            <td><ExecutionStatusBadge status={e.status} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
