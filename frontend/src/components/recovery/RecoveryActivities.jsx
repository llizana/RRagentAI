import { useEffect, useState } from "react";
import { useT } from "../../i18n.jsx";
import * as api from "../../services/recoveryApi.js";

/**
 * Recovery Activities (EPIC-06 · STORY-02): registra y muestra el trabajo de
 * Customer Success para un cliente. Operativo — nunca toca la Customer Health.
 */
const TYPE_OPTIONS = [
  ["Customer Call", "ra.type.call"], ["Executive Meeting", "ra.type.meeting"], ["Email", "ra.type.email"],
  ["Billing Review", "ra.type.billing"], ["Technical Investigation", "ra.type.tech"], ["Contract Discussion", "ra.type.contract"],
  ["Internal Follow-up", "ra.type.followup"], ["Other", "ra.type.other"],
];
const STATUS_OPTIONS = [
  ["Planned", "ra.status.planned"], ["In Progress", "ra.status.in_progress"], ["Completed", "ra.status.completed"], ["Cancelled", "ra.status.cancelled"],
];
const labelKey = (opts, v) => opts.find(([val]) => val === v)?.[1];
const statusSlug = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, "-");
const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : "—");

const blankForm = () => ({ type: "Customer Call", title: "", description: "", status: "Planned", relatedRecommendation: "" });

export default function RecoveryActivities({ customerId, user, findings }) {
  const t = useT();
  const [activities, setActivities] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm());
  const [busy, setBusy] = useState(false);

  const recommendations = [
    ...(findings?.recommendations?.immediate ?? []),
    ...(findings?.recommendations?.short_term ?? []),
    ...(findings?.recommendations?.renewal ?? []),
  ];

  async function reload() {
    try { setActivities(await api.getActivities(customerId)); } catch { /* noop */ }
  }
  useEffect(() => { reload(); }, [customerId]);

  function startAdd() { setEditing(null); setForm(blankForm()); setOpen(true); }
  function startEdit(a) {
    setEditing(a);
    setForm({ type: a.type, title: a.title, description: a.description ?? "", status: a.status, relatedRecommendation: a.relatedRecommendation ?? "" });
    setOpen(true);
  }

  async function submit(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setBusy(true);
    const payload = { ...form, relatedRecommendation: form.relatedRecommendation || null };
    try {
      if (editing) await api.updateActivity(editing.id, payload);
      else await api.createActivity(customerId, { ...payload, createdBy: user ?? null });
      setOpen(false); setEditing(null); setForm(blankForm());
      await reload();
    } catch { /* noop */ } finally { setBusy(false); }
  }

  async function remove(a) {
    try { await api.deleteActivity(a.id); await reload(); } catch { /* noop */ }
  }

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  return (
    <section className="card detw-recovery">
      <div className="ra-head">
        <h3>{t("ra.title")}</h3>
        {!open && <button className="primary sm" onClick={startAdd}>{t("ra.add")}</button>}
      </div>

      {open && (
        <form className="ra-form" onSubmit={submit}>
          <div className="ra-form-row">
            <label className="mp-field"><span>{t("ra.f.type")}</span>
              <select value={form.type} onChange={(e) => set({ type: e.target.value })}>
                {TYPE_OPTIONS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}
              </select>
            </label>
            <label className="mp-field"><span>{t("ra.f.status")}</span>
              <select value={form.status} onChange={(e) => set({ status: e.target.value })}>
                {STATUS_OPTIONS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}
              </select>
            </label>
          </div>
          <label className="mp-field"><span>{t("ra.f.title")}</span>
            <input value={form.title} onChange={(e) => set({ title: e.target.value })} autoFocus />
          </label>
          <label className="mp-field"><span>{t("ra.f.desc")}</span>
            <textarea rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} />
          </label>
          {recommendations.length > 0 && (
            <label className="mp-field"><span>{t("ra.f.reco")}</span>
              <select value={form.relatedRecommendation} onChange={(e) => set({ relatedRecommendation: e.target.value })}>
                <option value="">{t("ra.f.reco_none")}</option>
                {recommendations.map((r, i) => <option key={i} value={r}>{r}</option>)}
              </select>
            </label>
          )}
          <div className="ra-form-actions">
            <button type="button" className="ghost-btn sm" onClick={() => { setOpen(false); setEditing(null); }}>{t("mp.form.cancel")}</button>
            <button type="submit" className="primary sm" disabled={busy || !form.title.trim()}>{t(editing ? "ra.save" : "ra.add")}</button>
          </div>
        </form>
      )}

      {activities.length === 0 && !open && <p className="muted small">{t("ra.empty")}</p>}

      <ul className="ra-list">
        {activities.map((a) => (
          <li key={a.id} className="ra-item">
            <div className="ra-item-main">
              <span className="ra-type">{t(labelKey(TYPE_OPTIONS, a.type) ?? "ra.type.other")}</span>
              <strong>{a.title}</strong>
              <span className={`ra-status ra-status-${statusSlug(a.status)}`}>{t(labelKey(STATUS_OPTIONS, a.status) ?? "ra.status.planned")}</span>
            </div>
            {a.description && <p className="muted small ra-desc">{a.description}</p>}
            {a.relatedRecommendation && <p className="muted small ra-reco">↳ {a.relatedRecommendation}</p>}
            <div className="ra-meta muted small">
              {a.createdBy ?? "—"} · {fmt(a.createdAt)}
              <span className="ra-item-actions">
                <button className="link" onClick={() => startEdit(a)}>{t("ra.edit")}</button>
                <button className="link ra-del" onClick={() => remove(a)} aria-label={t("ra.delete")}>{t("ra.delete")}</button>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
