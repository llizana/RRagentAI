import { useEffect, useState } from "react";
import { useT } from "../../i18n.jsx";

/**
 * Formulario (modal) de creación/edición de un Monitoring Program (STORY-04).
 * Recolecta los campos y delega el guardado en el contenedor (onSubmit). La
 * validación es del backend: los mensajes recibidos se muestran en `errors`.
 * Reutiliza el estilo modal de la app (modal-backdrop / modal).
 */

// Valores de opción (coinciden con el modelo de dominio del backend). Las
// etiquetas visibles se traducen vía i18n; el backend valida igualmente.
const STATUSES = ["draft", "active", "inactive", "archived"];
const PRIORITIES = ["low", "medium", "high"];
const FREQUENCIES = ["every_minute", "hourly", "daily", "weekly", "monthly"];

const criteriaToRows = (criteria) => {
  const rows = Object.entries(criteria ?? {}).map(([key, value]) => ({
    key,
    value: typeof value === "object" ? JSON.stringify(value) : String(value ?? ""),
  }));
  return rows.length ? rows : [{ key: "", value: "" }];
};

export default function MonitoringProgramForm({ open, mode, initial, errors, submitting, onSubmit, onCancel }) {
  const t = useT();
  const [form, setForm] = useState(null);

  // Reinicia el estado al abrir o cambiar el programa en edición.
  useEffect(() => {
    if (!open) return;
    setForm({
      name: initial?.name ?? "",
      description: initial?.description ?? "",
      status: initial?.status ?? "draft",
      priority: initial?.priority ?? "medium",
      evaluationFrequency: initial?.evaluationFrequency ?? "daily",
      criteria: criteriaToRows(initial?.selectionCriteria),
    });
  }, [open, initial]);

  if (!open || !form) return null;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setRow = (i, patch) => set({ criteria: form.criteria.map((r, k) => (k === i ? { ...r, ...patch } : r)) });
  const addRow = () => set({ criteria: [...form.criteria, { key: "", value: "" }] });
  const removeRow = (i) => set({ criteria: form.criteria.filter((_, k) => k !== i) });

  function submit(e) {
    e.preventDefault();
    const selectionCriteria = {};
    for (const r of form.criteria) {
      const key = r.key.trim();
      if (key) selectionCriteria[key] = r.value;
    }
    onSubmit({
      name: form.name,
      description: form.description,
      status: form.status,
      priority: form.priority,
      evaluationFrequency: form.evaluationFrequency,
      selectionCriteria,
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={onCancel}>
      <form className="modal mp-form" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <h3 className="modal-title">{t(mode === "edit" ? "mp.form.edit_title" : "mp.form.create_title")}</h3>

        {errors?.length > 0 && (
          <ul className="mp-form-errors">
            {errors.map((er, i) => <li key={i}>{er}</li>)}
          </ul>
        )}

        <label className="mp-field">
          <span>{t("mp.form.name")}</span>
          <input value={form.name} onChange={(e) => set({ name: e.target.value })} autoFocus />
        </label>

        <label className="mp-field">
          <span>{t("mp.form.description")}</span>
          <textarea rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} />
        </label>

        <div className="mp-field-row">
          <label className="mp-field">
            <span>{t("mp.form.status")}</span>
            <select value={form.status} onChange={(e) => set({ status: e.target.value })}>
              {STATUSES.map((s) => <option key={s} value={s}>{t(`mp.status.${s}`)}</option>)}
            </select>
          </label>
          <label className="mp-field">
            <span>{t("mp.form.priority")}</span>
            <select value={form.priority} onChange={(e) => set({ priority: e.target.value })}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{t(`mp.priority.${p}`)}</option>)}
            </select>
          </label>
          <label className="mp-field">
            <span>{t("mp.form.frequency")}</span>
            <select value={form.evaluationFrequency} onChange={(e) => set({ evaluationFrequency: e.target.value })}>
              {FREQUENCIES.map((f) => <option key={f} value={f}>{t(`mp.freq.${f}`)}</option>)}
            </select>
          </label>
        </div>

        <div className="mp-criteria">
          <div className="mp-criteria-head">
            <span>{t("mp.form.criteria")}</span>
            <small className="muted">{t("mp.form.criteria_hint")}</small>
          </div>
          {form.criteria.map((r, i) => (
            <div className="mp-criteria-row" key={i}>
              <input placeholder={t("mp.form.criteria_key")} value={r.key} onChange={(e) => setRow(i, { key: e.target.value })} />
              <input placeholder={t("mp.form.criteria_value")} value={r.value} onChange={(e) => setRow(i, { value: e.target.value })} />
              <button type="button" className="icon-btn" aria-label={t("mp.form.remove")} title={t("mp.form.remove")} onClick={() => removeRow(i)}>
                <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
              </button>
            </div>
          ))}
          <button type="button" className="ghost-btn sm mp-add-criterion" onClick={addRow}>{t("mp.form.add_criterion")}</button>
        </div>

        <div className="modal-actions">
          <button type="button" className="ghost-btn" onClick={onCancel}>{t("mp.form.cancel")}</button>
          <button type="submit" className="primary sm" disabled={submitting}>{t(submitting ? "mp.form.saving" : "mp.form.save")}</button>
        </div>
      </form>
    </div>
  );
}
