import { CategoryBadge, ActivityStatusBadge, fmtTime } from "./activityUi.jsx";

/** Una entrada del feed de actividad (EPIC-07 · STORY-01). Solo presentación. */
export default function ActivityCard({ activity, selected, onSelect }) {
  return (
    <li
      className={`act-card${selected ? " selected" : ""}`}
      onClick={() => onSelect(activity.id)}
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(activity.id); } }}
      aria-selected={selected}
    >
      <div className="act-card-head">
        <CategoryBadge category={activity.category} />
        <ActivityStatusBadge status={activity.status} />
        <span className="act-time muted small">{fmtTime(activity.timestamp)}</span>
      </div>
      <strong>{activity.event}</strong>
      {activity.description && <p className="muted small act-desc">{activity.description}</p>}
      {activity.customerName && <p className="muted small">↳ {activity.customerName}</p>}
    </li>
  );
}
