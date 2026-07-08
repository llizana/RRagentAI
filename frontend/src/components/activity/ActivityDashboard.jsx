import { useEffect, useState, useCallback } from "react";
import { useT } from "../../i18n.jsx";
import ActivitySummaryCards from "./ActivitySummaryCards.jsx";
import RecentActivityWidget from "./RecentActivityWidget.jsx";
import ActivityCategorySummary from "./ActivityCategorySummary.jsx";
import RecentFailuresWidget from "./RecentFailuresWidget.jsx";
import { getActivitySummary, getRecentActivities } from "../../services/activityApi.js";

const POLL_MS = 8000;

/**
 * Activity Dashboard (EPIC-07 · STORY-04). Vista resumida del estado operativo
 * de BUBU. Todas las agregaciones provienen del backend (/summary, /recent).
 */
export default function ActivityDashboard({ onOpenActivity }) {
  const t = useT();
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);

  const refresh = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([getActivitySummary(), getRecentActivities(20)]);
      setSummary(s); setRecent(r);
    } catch { /* noop */ }
  }, []);

  useEffect(() => { refresh(); const timer = setInterval(refresh, POLL_MS); return () => clearInterval(timer); }, [refresh]);

  return (
    <div className="act-dash">
      <ActivitySummaryCards summary={summary} />
      <RecentActivityWidget activities={recent} onOpen={onOpenActivity} />
      <div className="act-dash-two">
        <ActivityCategorySummary byCategory={summary?.byCategory} />
        <RecentFailuresWidget failures={summary?.recentFailures} />
      </div>
    </div>
  );
}
