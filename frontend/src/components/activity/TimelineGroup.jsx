import TimelineEvent from "./TimelineEvent.jsx";

/** Grupo de eventos de un mismo día (EPIC-07 · STORY-02). */
export default function TimelineGroup({ label, events }) {
  return (
    <section className="tl-group">
      <h4 className="tl-day">{label}</h4>
      <ul className="tl-events">
        {events.map((e) => <TimelineEvent key={e.id} activity={e} />)}
      </ul>
    </section>
  );
}
