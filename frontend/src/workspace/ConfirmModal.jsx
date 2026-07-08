/** Modal de confirmación/aviso con el estilo de la app (reemplaza window.confirm). */
export default function ConfirmModal({ open, title, message, confirmLabel = "Confirmar", cancelLabel = "Cancelar", danger, hideCancel, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={onCancel}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        {title && <h3 className="modal-title">{title}</h3>}
        <p className="modal-msg">{message}</p>
        <div className="modal-actions">
          {!hideCancel && <button className="ghost-btn" onClick={onCancel}>{cancelLabel}</button>}
          <button className={danger ? "danger-btn" : "primary sm"} onClick={onConfirm} autoFocus>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
