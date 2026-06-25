import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import EmptyState from "../../components/AdminLayout/EmptyState.jsx";

/** Página placeholder de Monitoreo (EPIC-01: solo shell, sin datos). */
export default function Monitoring() {
  const t = useT();
  return (
    <section className="opsc-page">
      <SectionHeader title={t("ops.page.monitoring.title")} description={t("ops.page.monitoring.desc")} />
      <EmptyState message={t("ops.placeholder")} />
    </section>
  );
}
