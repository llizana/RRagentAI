import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import EmptyState from "../../components/AdminLayout/EmptyState.jsx";

/** Página placeholder de Salud de la plataforma (EPIC-01: solo shell, sin datos). */
export default function PlatformHealth() {
  const t = useT();
  return (
    <section className="opsc-page">
      <SectionHeader title={t("ops.page.platform.title")} description={t("ops.page.platform.desc")} />
      <EmptyState message={t("ops.placeholder")} />
    </section>
  );
}
