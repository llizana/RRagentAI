import { useNavigate } from "react-router-dom";
import { useT } from "../../i18n.jsx";
import ConfigurationStatusBadge from "./ConfigurationStatusBadge.jsx";

/**
 * Tarjeta de categoría de configuración (EPIC-09 · STORY-01): nombre,
 * descripción, estado, última actualización y botón Configurar (navega al
 * módulo). No edita configuración: solo navegación.
 */
export default function ConfigurationCategoryCard({ nameKey, descKey, status, lastUpdated, route }) {
  const t = useT();
  const navigate = useNavigate();
  return (
    <div className="card pcfg-card">
      <div className="pcfg-card-head">
        <h4>{t(nameKey)}</h4>
        {status && <ConfigurationStatusBadge status={status} />}
      </div>
      <p className="pcfg-card-desc">{t(descKey)}</p>
      <div className="pcfg-card-foot">
        <span className="muted small">
          {t("pcfg.last_updated")}: {lastUpdated ? new Date(lastUpdated).toLocaleString() : t("pcfg.never")}
        </span>
        {route && (
          <button className="wq-filter" onClick={() => navigate(route)}>{t("pcfg.configure")}</button>
        )}
      </div>
    </div>
  );
}
