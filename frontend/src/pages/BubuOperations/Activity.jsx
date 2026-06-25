import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import EmptyState from "../../components/AdminLayout/EmptyState.jsx";

/** Página placeholder de Actividad (EPIC-01: solo shell, sin datos). */
export default function Activity() {
  const t = useT();
  return (
    <section className="opsc-page">
      <SectionHeader title={t("ops.page.activity.title")} description={t("ops.page.activity.desc")} />
      <EmptyState message={t("ops.placeholder")} />
    </section>
  );
}
