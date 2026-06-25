import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import EmptyState from "../../components/AdminLayout/EmptyState.jsx";

/** Página placeholder de Configuración (EPIC-01: solo shell, sin datos). */
export default function Configuration() {
  const t = useT();
  return (
    <section className="opsc-page">
      <SectionHeader title={t("ops.page.configuration.title")} description={t("ops.page.configuration.desc")} />
      <EmptyState message={t("ops.placeholder")} />
    </section>
  );
}
