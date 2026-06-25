import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import DashboardGrid from "../../components/dashboard/DashboardGrid.jsx";
import DashboardCard from "../../components/dashboard/DashboardCard.jsx";

/**
 * Dashboard del BUBU Operations Center (STORY-03): esqueleto visual.
 * Rejilla de 6 tarjetas placeholder; cada una corresponde a una capacidad que
 * futuras stories/epics poblarán con datos reales. Sin datos de negocio.
 */
const CARDS = [
  { key: "queue", titleKey: "ops.dash.queue.title", descKey: "ops.dash.queue.desc" },
  { key: "programs", titleKey: "ops.dash.programs.title", descKey: "ops.dash.programs.desc" },
  { key: "scheduler", titleKey: "ops.dash.scheduler.title", descKey: "ops.dash.scheduler.desc" },
  { key: "activity", titleKey: "ops.dash.activity.title", descKey: "ops.dash.activity.desc" },
  { key: "health", titleKey: "ops.dash.health.title", descKey: "ops.dash.health.desc" },
  { key: "providers", titleKey: "ops.dash.providers.title", descKey: "ops.dash.providers.desc" },
];

export default function Dashboard() {
  const t = useT();
  return (
    <section className="opsc-page opsc-page-wide">
      <SectionHeader title={t("ops.page.dashboard.title")} description={t("ops.page.dashboard.desc")} />
      <DashboardGrid>
        {CARDS.map((c) => (
          <DashboardCard
            key={c.key}
            title={t(c.titleKey)}
            description={t(c.descKey)}
            status={t("ops.dash.soon")}
            emptyText={t("ops.dash.empty")}
          />
        ))}
      </DashboardGrid>
    </section>
  );
}
