import { useT } from "../../i18n.jsx";

/**
 * Próxima mejor acción (STORY-04): muestra la recomendación ya generada por la
 * Customer Health Intelligence. Solo presentación; no recalcula nada.
 */
export default function NextBestActionCard({ action }) {
  const t = useT();
  if (!action) return <span className="muted small">{t("wq.no_action")}</span>;
  return <span className="wq-action">{action}</span>;
}
