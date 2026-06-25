/**
 * Estado vacío / placeholder reutilizable.
 * Durante EPIC-01 las páginas no tienen datos: muestran este placeholder.
 * Icono SVG (estilo Lucide) para respetar el tema, no emojis.
 */
export default function EmptyState({ message }) {
  return (
    <div className="opsc-empty card">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 9h18M8 14h8" />
      </svg>
      <p className="muted">{message}</p>
    </div>
  );
}
