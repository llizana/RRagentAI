import { useEffect, useState, useCallback } from "react";
import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import ActivityFilters from "../../components/activity/ActivityFilters.jsx";
import ActivityFeed from "../../components/activity/ActivityFeed.jsx";
import ActivityDetailsPanel from "../../components/activity/ActivityDetailsPanel.jsx";
import ActivityTimeline from "../../components/activity/ActivityTimeline.jsx";
import ActivityDashboard from "../../components/activity/ActivityDashboard.jsx";
import { getActivities } from "../../services/activityApi.js";

const VIEWS = [["dashboard", "act.view.dashboard"], ["feed", "act.view.feed"], ["timeline", "act.view.timeline"]];

const POLL_MS = 8000;

/**
 * Platform Activity Center (EPIC-07 · STORY-01). Observa la actividad autónoma
 * de BUBU: feed cronológico con filtros, búsqueda y detalle. Solo lectura.
 */
export default function PlatformActivity() {
  const t = useT();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [view, setView] = useState("dashboard");

  const openActivity = (id) => { setView("feed"); setSelectedId(id); };

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const { items } = await getActivities({ category, status, q: search, pageSize: 200 });
      setActivities(items);
      setError(false);
    } catch {
      if (!silent) setError(true);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [category, status, search]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const timer = setInterval(() => refresh({ silent: true }), POLL_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const selected = activities.find((a) => a.id === selectedId) ?? null;

  return (
    <section className="opsc-page opsc-page-wide act-page">
      <SectionHeader title={t("act.title")} description={t("act.subtitle")} />

      <div className="act-views">
        {VIEWS.map(([v, k]) => (
          <button key={v} className={`wq-filter${view === v ? " active" : ""}`} aria-pressed={view === v} onClick={() => setView(v)}>{t(k)}</button>
        ))}
      </div>
      {view === "dashboard" && <ActivityDashboard onOpenActivity={openActivity} />}

      {view !== "dashboard" && (
        <>
          <ActivityFilters category={category} status={status} search={search} onCategory={setCategory} onStatus={setStatus} onSearch={setSearch} />
          {loading && <p className="muted">{t("act.loading")}</p>}
          {!loading && error && <p className="mp-error">{t("act.error")}</p>}
          {!loading && !error && view === "feed" && (
            <div className="act-split">
              <div className="act-split-list">
                <ActivityFeed activities={activities} selectedId={selectedId} onSelect={setSelectedId} />
              </div>
              <ActivityDetailsPanel activity={selected} />
            </div>
          )}
          {!loading && !error && view === "timeline" && <ActivityTimeline activities={activities} />}
        </>
      )}
    </section>
  );
}
