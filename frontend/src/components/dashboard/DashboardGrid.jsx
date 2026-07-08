/**
 * Rejilla responsiva del dashboard del Operations Center.
 * Solo presentación: envuelve las tarjetas en un grid que se adapta al ancho.
 * Reutilizable por futuras stories que añadan tarjetas con datos reales.
 */
export default function DashboardGrid({ children }) {
  return <div className="opsc-grid">{children}</div>;
}
