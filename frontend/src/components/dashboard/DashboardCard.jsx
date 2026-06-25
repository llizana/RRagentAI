/**
 * Tarjeta reutilizable del dashboard del Operations Center.
 * Contiene: título, descripción corta, indicador de estado futuro (badge) y
 * contenido placeholder. Cuando una futura story tenga datos reales, los pasa
 * vía `children` (reemplazan el placeholder). Solo presentación, sin lógica.
 */
export default function DashboardCard({ title, description, status, emptyText, children }) {
  return (
    <article className="opsc-card card">
      <header className="opsc-card-head">
        <h3>{title}</h3>
        {status && <span className="opsc-badge">{status}</span>}
      </header>
      {description && <p className="opsc-card-desc muted">{description}</p>}
      <div className="opsc-card-body">
        {children ?? <p className="opsc-card-empty muted small">{emptyText}</p>}
      </div>
    </article>
  );
}
