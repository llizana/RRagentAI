import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import EmptyState from "../../components/AdminLayout/EmptyState.jsx";

/** Página placeholder del Dashboard (EPIC-01: solo shell, sin datos). */
export default function Dashboard() {
  const t = useT();
  return (
    <section className="opsc-page">
      <SectionHeader title={t("ops.page.dashboard.title")} description={t("ops.page.dashboard.desc")} />
      <EmptyState message={t("ops.placeholder")} />
    </section>
  );
}
