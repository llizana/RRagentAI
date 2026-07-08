/**
 * Tarjeta reutilizable del dashboard del Operations Center.
 * Contiene: título, descripción corta, badge de estado (opcional, con tono) y
 * contenido (children) o placeholder. Si recibe `onClick` se vuelve clicable
 * (navega a la sección correspondiente). Solo presentación.
 */
export default function DashboardCard({ title, description, status, statusTone, emptyText, onClick, children }) {
  const clickable = typeof onClick === "function";
  return (
    <article
      className={`opsc-card card${clickable ? " opsc-card-clickable" : ""}`}
      {...(clickable
        ? { role: "button", tabIndex: 0, onClick, onKeyDown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } }
        : {})}
    >
      <header className="opsc-card-head">
        <h3>{title}</h3>
        {status && <span className={`opsc-badge${statusTone ? ` opsc-badge-${statusTone}` : ""}`}>{status}</span>}
      </header>
      {description && <p className="opsc-card-desc muted">{description}</p>}
      <div className="opsc-card-body">
        {children ?? <p className="opsc-card-empty muted small">{emptyText}</p>}
      </div>
    </article>
  );
}
