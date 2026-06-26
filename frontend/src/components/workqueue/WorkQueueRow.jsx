import { useT } from "../../i18n.jsx";
import PriorityBadge from "./PriorityBadge.jsx";
import NextBestActionCard from "./NextBestActionCard.jsx";

const astatusKey = (s) => String(s ?? "Unassigned").toLowerCase().replace(/\s+/g, "-");

/** Fila del work queue (STORY-04). Solo presentación; acciones delegadas. */
export default function WorkQueueRow({ entry, onView, onChat, onAssign }) {
  const t = useT();
  const assigned = !!entry.assignedExecutive;
  return (
    <tr>
      <td><PriorityBadge priority={entry.priority} /></td>
      <td>
        <strong>{entry.customerName}</strong>
        <div className="muted small">{entry.customerId}</div>
      </td>
      <td>{entry.recommendationSummary ? <span className="muted small">{entry.healthStatus} · {entry.healthTrend}</span> : "—"}</td>
      <td><NextBestActionCard action={entry.recommendationSummary} /></td>
      <td>{entry.assignedExecutive ?? <span className="muted">{t("wq.unassigned")}</span>}</td>
      <td><span className={`wq-astatus wq-astatus-${astatusKey(entry.assignmentStatus)}`}>{t(`wq.astatus.${astatusKey(entry.assignmentStatus)}`)}</span></td>
      <td className="wq-col-actions">
        <div className="wq-actions">
          <button className="ghost-btn sm" onClick={() => onView(entry)}>{t("wq.action.view")}</button>
          <button className="ghost-btn sm" onClick={() => onChat(entry)}>{t("wq.action.chat")}</button>
          <button className="primary sm" onClick={() => onAssign(entry)}>{t(assigned ? "wq.action.reassign" : "wq.action.assign")}</button>
        </div>
      </td>
    </tr>
  );
}
