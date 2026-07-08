import { useT } from "../../i18n.jsx";
import ActivityCard from "./ActivityCard.jsx";

/** Feed de actividad en orden cronológico inverso (EPIC-07 · STORY-01). */
export default function ActivityFeed({ activities, selectedId, onSelect }) {
  const t = useT();
  if (!activities.length) return <p className="muted">{t("act.empty")}</p>;
  return (
    <ul className="act-feed">
      {activities.map((a) => (
        <ActivityCard key={a.id} activity={a} selected={selectedId === a.id} onSelect={onSelect} />
      ))}
    </ul>
  );
}
