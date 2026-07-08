import { useT } from "../../i18n.jsx";

/** Sección con título que agrupa tarjetas de configuración (EPIC-09 · STORY-01). */
export default function ConfigurationSection({ titleKey, children }) {
  const t = useT();
  return (
    <section className="pcfg-section">
      <h3 className="pcfg-section-title">{t(titleKey)}</h3>
      <div className="pcfg-grid">{children}</div>
    </section>
  );
}
