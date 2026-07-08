import { useEffect, useState, useCallback } from "react";
import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import PlatformHealthSummary from "../../components/health/PlatformHealthSummary.jsx";
import ComponentHealthGrid from "../../components/health/ComponentHealthGrid.jsx";
import ComponentDetailsPanel from "../../components/health/ComponentDetailsPanel.jsx";
import { getSummary } from "../../services/platformHealthApi.js";

/**
 * Platform Health Dashboard (EPIC-08 · STORY-01 + STORY-04). Vista operativa de
 * la salud de la plataforma: estado global, conteos, grid de componentes y
 * detalle. Solo lectura, con refresh manual (sin auto-refresh). Consume el
 * endpoint /summary, que ya agrega todo en el backend.
 */
export default function PlatformHealth() {
  const t = useT();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const refresh = useCallback(async ({ initial = false } = {}) => {
    initial ? setLoading(true) : setRefreshing(true);
    try {
      setSummary(await getSummary());
      setError(false);
    } catch {
      setError(true);
    } finally {
      initial ? setLoading(false) : setRefreshing(false);
    }
  }, []);

  useEffect(() => { refresh({ initial: true }); }, [refresh]);

  const components = summary?.items ?? [];
  const selected = components.find((c) => c.id === selectedId) ?? null;

  return (
    <section className="opsc-page act-page">
      <SectionHeader title={t("ops.page.platform.title")} description={t("ops.page.platform.desc")} />

      <div className="health-toolbar">
        <button
          className="wq-filter"
          onClick={() => refresh()}
          disabled={loading || refreshing}
          aria-label={t("health.refresh")}
        >
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={refreshing ? "health-spin" : ""} aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
          </svg>
          <span>{t("health.refresh")}</span>
        </button>
      </div>

      {loading && <p className="muted">{t("health.loading")}</p>}
      {!loading && error && <p className="mp-error">{t("health.error")}</p>}

      {!loading && !error && summary && (
        <>
          <PlatformHealthSummary summary={summary} />
          <h3 className="health-section-title">{t("health.components")}</h3>
          <div className="health-layout">
            <ComponentHealthGrid components={components} selectedId={selectedId} onSelect={setSelectedId} />
            <ComponentDetailsPanel component={selected} />
          </div>
        </>
      )}
    </section>
  );
}
