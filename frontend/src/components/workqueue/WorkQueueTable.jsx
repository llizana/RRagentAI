import { useT } from "../../i18n.jsx";
import WorkQueueRow from "./WorkQueueRow.jsx";

/** Tabla del Operational Work Queue (STORY-04). Reutiliza el estilo mp-table. */
export default function WorkQueueTable({ entries, onView, onChat, onAssign }) {
  const t = useT();
  return (
    <table className="mp-table wq-table">
      <thead>
        <tr>
          <th>{t("wq.col.customer")}</th>
          <th>{t("wq.col.health")}</th>
          <th>{t("wq.col.event")}</th>
          <th>{t("wq.col.reason")}</th>
          <th>{t("wq.col.priority")}</th>
          <th>{t("wq.col.owner")}</th>
          <th>{t("wq.col.status")}</th>
          <th className="wq-col-actions">{t("wq.col.actions")}</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((e) => (
          <WorkQueueRow key={e.customerId} entry={e} onView={onView} onChat={onChat} onAssign={onAssign} />
        ))}
      </tbody>
    </table>
  );
}
