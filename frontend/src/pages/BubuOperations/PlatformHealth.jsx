import { useEffect, useState, useCallback } from "react";
import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import PlatformHealthCard from "../../components/health/PlatformHealthCard.jsx";
import ComponentDetailsPanel from "../../components/health/ComponentDetailsPanel.jsx";
import { getComponents } from "../../services/platformHealthApi.js";

/**
 * Platform Health Center (EPIC-08 · STORY-01). Vista centralizada de la salud
 * operativa de los componentes de la plataforma. Solo lectura: nunca ejecuta
 * lógica de negocio ni acciones administrativas.
 */
export default function PlatformHealth() {
  const t = useT();
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setComponents(await getComponents());
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const selected = components.find((c) => c.id === selectedId) ?? null;

  return (
    <section className="opsc-page act-page">
      <SectionHeader title={t("ops.page.platform.title")} description={t("ops.page.platform.desc")} />

      {loading && <p className="muted">{t("health.loading")}</p>}
      {!loading && error && <p className="mp-error">{t("health.error")}</p>}

      {!loading && !error && (
        <div className="health-layout">
          <div className="health-grid">
            {components.map((c) => (
              <PlatformHealthCard key={c.id} component={c} selected={c.id === selectedId} onSelect={setSelectedId} />
            ))}
          </div>
          <ComponentDetailsPanel component={selected} />
        </div>
      )}
    </section>
  );
}
