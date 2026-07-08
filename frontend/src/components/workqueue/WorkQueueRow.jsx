import { useT } from "../../i18n.jsx";
import PriorityBadge from "./PriorityBadge.jsx";
import NextBestActionCard from "./NextBestActionCard.jsx";

const astatusKey = (s) => String(s ?? "Unassigned").toLowerCase().replace(/\s+/g, "-");

export default function WorkQueueRow({ entry, onView, onChat, onAssign }) {
  const t = useT();

  // Un solo responsable: admin tiene prioridad sobre claim de usuario.
  const isAdminAssigned = !!entry.assignedExecutive;
  const isUserClaimed   = !isAdminAssigned && !!entry.portfolioOwner;
  const owner           = entry.assignedExecutive ?? entry.portfolioOwner ?? null;

  // Estado efectivo: si el usuario lo tomó pero el admin no lo asignó formalmente,
  // igual se muestra como "Asignado" para que el admin vea que está en curso.
  const statusKey = isUserClaimed ? "assigned" : astatusKey(entry.assignmentStatus);

  const hkey = String(entry.healthStatus ?? "stable").toLowerCase();

  return (
    <tr>
      {/* 1. CLIENTE */}
      <td>
        <strong>{entry.customerName}</strong>
        <div style={{display:"flex", alignItems:"center", gap:"0.35rem"}}>
          <span className="muted small">{t("common.account_id")}:</span>
          <span className="detw-account-chip">{entry.customerId}</span>
        </div>
      </td>
      {/* 2. SALUD */}
      <td>{entry.healthStatus
        ? <span className={`wq-health wq-health-${hkey}`}>{t(`wq.health.${hkey}`)}</span>
        : "—"}</td>
      {/* 3. EVENTO */}
      <td>
        {entry.lastEventId
          ? <span className="wq-event-id">#{entry.lastEventId.split("-").pop()?.slice(0, 8)}</span>
          : <span className="muted">—</span>}
      </td>
      {/* 4. RAZÓN */}
      <td><NextBestActionCard action={entry.recommendationSummary} /></td>
      {/* 4. PRIORIDAD */}
      <td><PriorityBadge priority={entry.priority} /></td>
      {/* 5. RESPONSABLE */}
      <td>
        {owner
          ? <div className="wq-owner-row">
              <span className={`wq-owner-tag ${isAdminAssigned ? "wq-owner-tag-admin" : "wq-owner-tag-user"}`}>
                {t(isAdminAssigned ? "wq.owner.admin" : "wq.owner.user")}
              </span>
              <span>{owner}</span>
            </div>
          : <span className="muted">{t("wq.unassigned")}</span>}
      </td>
      {/* 6. ESTADO */}
      <td>
        <span className={`wq-astatus wq-astatus-${statusKey}`}>
          {t(`wq.astatus.${statusKey}`)}
        </span>
      </td>
      {/* 7. ACCIONES */}
      <td className="wq-col-actions">
        <div className="wq-actions">
          <button className="ghost-btn sm" onClick={() => onView(entry)}>{t("wq.action.view")}</button>
          <button className="ghost-btn sm" onClick={() => onChat(entry)}>{t("wq.action.chat")}</button>
          <button className="primary sm" onClick={() => onAssign(entry)}>
            {t(isAdminAssigned ? "wq.action.reassign" : "wq.action.assign")}
          </button>
        </div>
      </td>
    </tr>
  );
}
