import { useEffect, useState } from "react";
import { useT } from "../../i18n.jsx";
import * as api from "../../services/recoveryApi.js";

/**
 * Follow-up Management (EPIC-06 · STORY-03): planifica y sigue acciones
 * pendientes de recuperación. Operativo — nunca toca la Customer Health.
 * El estado "vencido" lo deriva el backend (flag `overdue`).
 */
const STATUS_OPTIONS = [
  ["Planned", "fu.status.planned"], ["Scheduled", "fu.status.scheduled"], ["Completed", "fu.status.completed"], ["Cancelled", "fu.status.cancelled"],
];
const labelKey = (v) => STATUS_OPTIONS.find(([val]) => val === v)?.[1];
const statusSlug = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, "-");
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString() : "—");

const blankForm = () => ({ title: "", description: "", dueDate: "", status: "Planned", notes: "" });

export default function FollowUpManagement({ customerId, user }) {
  const t = useT();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm());
  const [busy, setBusy] = useState(false);

  async function reload() {
    try { setItems(await api.getFollowUps(customerId)); } catch { /* noop */ }
  }
  useEffect(() => { reload(); }, [customerId]);

  function startAdd() { setEditing(null); setForm(blankForm()); setOpen(true); }
  function startEdit(f) {
    setEditing(f);
    setForm({ title: f.title, description: f.description ?? "", dueDate: f.dueDate ?? "", status: f.status, notes: f.notes ?? "" });
    setOpen(true);
  }

  async function submit(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setBusy(true);
    const payload = { ...form, dueDate: form.dueDate || null };
    try {
      if (editing) await api.updateFollowUp(editing.id, payload);
      else await api.createFollowUp(customerId, { ...payload, assignedExecutive: user ?? null });
      setOpen(false); setEditing(null); setForm(blankForm());
      await reload();
    } catch { /* noop */ } finally { setBusy(false); }
  }

  async function complete(f) { try { await api.updateFollowUp(f.id, { status: "Completed" }); await reload(); } catch { /* noop */ } }
  async function remove(f) { try { await api.deleteFollowUp(f.id); await reload(); } catch { /* noop */ } }

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const isClosed = (f) => f.status === "Completed" || f.status === "Cancelled";

  return (
    <section className="card detw-followups">
      <div className="ra-head">
        <h3>{t("fu.title")}</h3>
        {!open && <button className="primary sm" onClick={startAdd}>{t("fu.add")}</button>}
      </div>

      {open && (
        <form className="ra-form" onSubmit={submit}>
          <label className="mp-field"><span>{t("fu.f.title")}</span>
            <input value={form.title} onChange={(e) => set({ title: e.target.value })} autoFocus />
          </label>
          <div className="ra-form-row">
            <label className="mp-field"><span>{t("fu.f.due")}</span>
              <input type="date" value={form.dueDate} onChange={(e) => set({ dueDate: e.target.value })} />
            </label>
            <label className="mp-field"><span>{t("fu.f.status")}</span>
              <select value={form.status} onChange={(e) => set({ status: e.target.value })}>
                {STATUS_OPTIONS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}
              </select>
            </label>
          </div>
          <label className="mp-field"><span>{t("fu.f.notes")}</span>
            <textarea rows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
          </label>
          <div className="ra-form-actions">
            <button type="button" className="ghost-btn sm" onClick={() => { setOpen(false); setEditing(null); }}>{t("mp.form.cancel")}</button>
            <button type="submit" className="primary sm" disabled={busy || !form.title.trim()}>{t(editing ? "fu.save" : "fu.add")}</button>
          </div>
        </form>
      )}

      {items.length === 0 && !open && <p className="muted small">{t("fu.empty")}</p>}

      <ul className="ra-list">
        {items.map((f) => (
          <li key={f.id} className={`ra-item${f.overdue ? " fu-overdue" : ""}`}>
            <div className="ra-item-main">
              <strong>{f.title}</strong>
              {f.overdue && <span className="fu-badge-overdue">{t("fu.overdue")}</span>}
              <span className={`ra-status ra-status-${statusSlug(f.status)}`}>{t(labelKey(f.status) ?? "fu.status.planned")}</span>
            </div>
            <p className="muted small">{t("fu.due")}: {fmtDate(f.dueDate)}{f.assignedExecutive ? ` · ${f.assignedExecutive}` : ""}</p>
            {f.notes && <p className="muted small ra-desc">{f.notes}</p>}
            <div className="ra-meta muted small">
              <span className="ra-item-actions">
                {!isClosed(f) && <button className="link" onClick={() => complete(f)}>{t("fu.complete")}</button>}
                <button className="link" onClick={() => startEdit(f)}>{t("ra.edit")}</button>
                <button className="link ra-del" onClick={() => remove(f)}>{t("ra.delete")}</button>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
