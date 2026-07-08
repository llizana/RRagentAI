import { useState } from "react";
import { useT } from "../../i18n.jsx";
import { CategoryBadge, ActivityStatusBadge } from "./activityUi.jsx";

const hm = (iso) => (iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—");

/** Un evento del timeline (EPIC-07 · STORY-02). Expandible para ver el detalle. */
export default function TimelineEvent({ activity }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <li className="tl-event">
      <button className="tl-event-row" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="tl-time muted small">{hm(activity.timestamp)}</span>
        <CategoryBadge category={activity.category} />
        <span className="tl-event-text">{activity.event}</span>
        <ActivityStatusBadge status={activity.status} />
        <span className="tl-chevron" aria-hidden="true">{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="tl-event-detail muted small">
          {activity.description && <p>{activity.description}</p>}
          <p>{t("act.d.component")}: {activity.source ?? "—"}{activity.customerName ? ` · ${activity.customerName}` : ""}</p>
        </div>
      )}
    </li>
  );
}
