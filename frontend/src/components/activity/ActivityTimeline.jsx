import { useT } from "../../i18n.jsx";
import TimelineGroup from "./TimelineGroup.jsx";

const dayOf = (iso) => String(iso ?? "").slice(0, 10);

/**
 * Activity Timeline (EPIC-07 · STORY-02): vista cronológica agrupada por día,
 * más reciente primero. Consume la actividad ya producida; no genera eventos.
 */
export default function ActivityTimeline({ activities }) {
  const t = useT();
  if (!activities.length) return <p className="muted">{t("act.empty")}</p>;

  // Las actividades llegan ya en orden más reciente primero.
  const groups = new Map();
  for (const a of activities) {
    const d = dayOf(a.timestamp);
    if (!groups.has(d)) groups.set(d, []);
    groups.get(d).push(a);
  }

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const label = (d) => (d === today ? t("act.today") : d === yesterday ? t("act.yesterday") : d);

  return (
    <div className="tl">
      {[...groups.entries()]
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([day, events]) => <TimelineGroup key={day} label={label(day)} events={events} />)}
    </div>
  );
}
