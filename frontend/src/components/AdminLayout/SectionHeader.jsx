/**
 * Encabezado reutilizable de una sección del Operations Center.
 * Solo presentación (UI): recibe título y descripción ya traducidos.
 * Pensado para reutilizarse en las páginas de futuras stories.
 */
export default function SectionHeader({ title, description }) {
  return (
    <header className="opsc-section-header">
      <h1>{title}</h1>
      {description && <p className="muted">{description}</p>}
    </header>
  );
}
