import { useEffect, useState } from "react";
import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import ConfigurationSection from "../../components/configuration/ConfigurationSection.jsx";
import ConfigurationCategoryCard from "../../components/configuration/ConfigurationCategoryCard.jsx";
import { getConfiguration } from "../../services/configurationApi.js";

/**
 * Platform Configuration Center (EPIC-09 · STORY-01). Workspace de navegación
 * administrativa: muestra las categorías de configuración con su estado y
 * permite acceder a cada módulo. No edita configuración directamente.
 */
const CATEGORIES = [
  { domain: "Monitoring", nameKey: "pcfg.cat.monitoring.name", descKey: "pcfg.cat.monitoring.desc", route: "/admin/configuration/monitoring" },
  { domain: "Artificial Intelligence", nameKey: "pcfg.cat.ai.name", descKey: "pcfg.cat.ai.desc", route: "/admin/configuration/ai" },
  { domain: "Platform", nameKey: "pcfg.cat.platform.name", descKey: "pcfg.cat.platform.desc", route: null },
  { domain: "General", nameKey: "pcfg.cat.general.name", descKey: "pcfg.cat.general.desc", route: null },
];

export default function PlatformConfiguration() {
  const t = useT();
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await getConfiguration();
        setDomains(res.domains ?? []);
        setError(false);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const metaOf = (domain) => domains.find((d) => d.domain === domain) ?? {};

  return (
    <section className="opsc-page act-page">
      <SectionHeader title={t("ops.page.configuration.title")} description={t("ops.page.configuration.desc")} />

      {loading && <p className="muted">{t("pcfg.loading")}</p>}
      {!loading && error && <p className="mp-error">{t("pcfg.error")}</p>}

      {!loading && !error && (
        <ConfigurationSection titleKey="pcfg.section.categories">
          {CATEGORIES.map((c) => {
            const m = metaOf(c.domain);
            return (
              <ConfigurationCategoryCard
                key={c.domain}
                nameKey={c.nameKey}
                descKey={c.descKey}
                status={m.status}
                lastUpdated={m.lastUpdated}
                route={c.route}
              />
            );
          })}
        </ConfigurationSection>
      )}
    </section>
  );
}
