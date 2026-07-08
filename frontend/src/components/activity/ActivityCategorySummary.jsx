import { useT } from "../../i18n.jsx";
import { catKey } from "./activityUi.jsx";

/** Resumen de actividad por categoría (EPIC-07 · STORY-04). Tabla simple. */
export default function ActivityCategorySummary({ byCategory }) {
  const t = useT();
  const rows = Object.entries(byCategory ?? {}).sort((a, b) => b[1] - a[1]);
  return (
    <section className="card act-widget">
      <h3>{t("act.dash.by_category")}</h3>
      {rows.length === 0 && <p className="muted small">{t("act.empty")}</p>}
      {rows.length > 0 && (
        <table className="act-cat-table">
          <tbody>
            {rows.map(([cat, n]) => (
              <tr key={cat}><td>{t(catKey(cat))}</td><td className="act-cat-count">{n}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
