import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import DashboardGrid from "../../components/dashboard/DashboardGrid.jsx";
import DashboardCard from "../../components/dashboard/DashboardCard.jsx";
import { request } from "../../api.js";
import { getActivitySummary } from "../../services/activityApi.js";
import { getPlatformHealth } from "../../services/platformHealthApi.js";

const POLL_MS = 15000;
const HEALTH_TONE = { Healthy: "ok", Warning: "warn", Critical: "crit", Offline: "off" };

/**
 * Dashboard del BUBU Operations Center. Vista general en vivo: cada tarjeta
 * resume una capacidad consumiendo su API y enlaza a su sección. Solo lectura;
 * tolerante a fallos por tarjeta (si una API falla, esa tarjeta muestra "—").
 */
export default function Dashboard() {
  const t = useT();
  const navigate = useNavigate();
  const [d, setD] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const safe = (p) => p.then((v) => v).catch(() => undefined);
    const [queue, programs, scheduler, activity, health, provider] = await Promise.all([
      safe(request("/api/admin/work-queue")),
      safe(request("/api/admin/programs")),
      safe(request("/api/admin/scheduler")),
      safe(getActivitySummary()),
      safe(getPlatformHealth()),
      safe(request("/api/provider")),
    ]);
    setD({ queue, programs, scheduler, activity, health, provider });
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  const kpi = (value, label) => (
    <div className="opsc-kpi"><b>{value}</b><span>{label}</span></div>
  );
  const num = (n) => (n ?? n === 0 ? n : "—");

  const programsList = Array.isArray(d?.programs) ? d.programs : d?.programs?.programs ?? [];
  const activePrograms = d?.scheduler?.activePrograms ?? programsList.filter((p) => p.status === "active").length;
  const health = d?.health;
  const provider = d?.provider;
  const activeProvider = provider?.providers?.find((p) => p.id === provider.active);

  return (
    <section className="opsc-page opsc-page-wide">
      <SectionHeader title={t("ops.page.dashboard.title")} description={t("ops.page.dashboard.desc")} />
      {loading && !d && <p className="muted">{t("ops.dash.loading")}</p>}
      <DashboardGrid>
        <DashboardCard
          title={t("ops.dash.queue.title")} description={t("ops.dash.queue.desc")}
          onClick={() => navigate("/admin/work-queue")}
        >
          {kpi(Array.isArray(d?.queue) ? d.queue.length : "—", t("ops.dash.unit.customers"))}
        </DashboardCard>

        <DashboardCard
          title={t("ops.dash.programs.title")} description={t("ops.dash.programs.desc")}
          onClick={() => navigate("/admin/monitoring")}
        >
          {kpi(d?.scheduler || programsList.length ? activePrograms : "—", t("ops.dash.unit.programs"))}
        </DashboardCard>

        <DashboardCard
          title={t("ops.dash.scheduler.title")} description={t("ops.dash.scheduler.desc")}
          status={d?.scheduler ? t(d.scheduler.running ? "ops.dash.sched.running" : "ops.dash.sched.stopped") : null}
          statusTone={d?.scheduler ? (d.scheduler.running ? "ok" : "off") : null}
          onClick={() => navigate("/admin/scheduler")}
        >
          {kpi(num(d?.scheduler?.activePrograms), t("ops.dash.unit.programs"))}
        </DashboardCard>

        <DashboardCard
          title={t("ops.dash.activity.title")} description={t("ops.dash.activity.desc")}
          onClick={() => navigate("/admin/activity")}
        >
          {kpi(num(d?.activity?.today), t("ops.dash.unit.events"))}
          {d?.activity && d.activity.failed > 0 && (
            <p className="opsc-kpi-sub cfg-msg-err">{t("ops.dash.unit.failed", { n: d.activity.failed })}</p>
          )}
        </DashboardCard>

        <DashboardCard
          title={t("ops.dash.health.title")} description={t("ops.dash.health.desc")}
          status={health ? t(`health.status.${String(health.status).toLowerCase()}`) : null}
          statusTone={health ? HEALTH_TONE[health.status] : null}
          onClick={() => navigate("/admin/platform-health")}
        >
          {kpi(health ? `${health.healthy}/${health.components}` : "—", t("ops.dash.unit.health"))}
        </DashboardCard>

        <DashboardCard
          title={t("ops.dash.providers.title")} description={t("ops.dash.providers.desc")}
          onClick={() => navigate("/admin/configuration/ai")}
        >
          {provider?.providers?.length ? (
            <div className="opsc-kpi">
              <b>{activeProvider?.label ?? provider.active ?? "—"}</b>
              <span>{t("ops.dash.providers.active")}</span>
              <ul className="opsc-provider-list">
                {provider.providers.map((p) => (
                  <li key={p.id} className={p.id === provider.active ? "active" : ""}>
                    <span className="opsc-provider-name">{p.label}</span>
                    <span className="muted small">{p.model}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : kpi("—", t("ops.dash.providers.active"))}
        </DashboardCard>
      </DashboardGrid>
    </section>
  );
}
