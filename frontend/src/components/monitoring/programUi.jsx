import { useT } from "../../i18n.jsx";

/**
 * Piezas de presentación compartidas por la tabla y la tarjeta de Monitoring
 * Programs (STORY-04): badge de estado, contador de criterios y botones de
 * acción. Evita duplicar el bloque de acciones entre ambas vistas.
 */

export const criteriaCount = (program) => Object.keys(program?.selectionCriteria ?? {}).length;

export function StatusBadge({ status }) {
  const t = useT();
  return <span className={`mp-badge mp-badge-${status}`}>{t(`mp.status.${status}`)}</span>;
}

export function ProgramActions({ program, onEdit, onToggleStatus, onDelete }) {
  const t = useT();
  const isActive = program.status === "active";
  return (
    <div className="mp-actions">
      <button className="icon-btn" aria-label={t("mp.action.edit")} title={t("mp.action.edit")} onClick={() => onEdit(program)}>
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
      </button>
      <button className="icon-btn" aria-label={t(isActive ? "mp.action.deactivate" : "mp.action.activate")} title={t(isActive ? "mp.action.deactivate" : "mp.action.activate")} onClick={() => onToggleStatus(program)}>
        {isActive ? (
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4l14 8-14 8V4Z" /></svg>
        )}
      </button>
      <button className="icon-btn mp-danger" aria-label={t("mp.action.delete")} title={t("mp.action.delete")} onClick={() => onDelete(program)}>
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6" /></svg>
      </button>
    </div>
  );
}
