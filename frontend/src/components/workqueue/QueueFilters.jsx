import { useT } from "../../i18n.jsx";

/** Filtros del work queue (STORY-04): prioridad + estado de asignación. */
const FILTERS = ["all", "critical", "high", "medium", "low", "assigned", "unassigned"];

export default function QueueFilters({ active, onChange }) {
  const t = useT();
  return (
    <div className="wq-filters" role="group" aria-label={t("wq.filter.all")}>
      {FILTERS.map((f) => (
        <button
          key={f}
          type="button"
          className={`wq-filter${active === f ? " active" : ""}`}
          aria-pressed={active === f}
          onClick={() => onChange(f)}
        >
          {t(`wq.filter.${f}`)}
        </button>
      ))}
    </div>
  );
}
