import { useEffect, useState } from "react";
import { useT } from "../../i18n.jsx";
import * as api from "../../services/recoveryApi.js";

/**
 * Recovery Validation (EPIC-06 · STORY-04): documenta el resultado del esfuerzo
 * de recuperación y cierra el proceso. Operativo — NUNCA recalcula la Customer
 * Health. Append-only: cada validación queda en el historial.
 */
const OUTCOME_OPTIONS = [
  ["Successfully Recovered", "rv.outcome.recovered"], ["Partially Recovered", "rv.outcome.partial"],
  ["Monitoring Required", "rv.outcome.monitoring"], ["Escalated", "rv.outcome.escalated"],
  ["Closed Without Resolution", "rv.outcome.closed"],
];
const labelKey = (v) => OUTCOME_OPTIONS.find(([val]) => val === v)?.[1];
const outcomeSlug = (v) => String(v ?? "").toLowerCase().replace(/[^a-z]+/g, "-");
const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : "—");

export default function RecoveryValidation({ customerId, user, findings }) {
  const t = useT();
  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ outcome: "Successfully Recovered", executiveSummary: "", lessonsLearned: "" });
  const [busy, setBusy] = useState(false);

  async function reload() {
    try {
      const [l, h] = await Promise.all([api.getValidation(customerId), api.getRecoveryHistory(customerId)]);
      setLatest(l); setHistory(h);
    } catch { /* noop */ }
  }
  useEffect(() => { reload(); }, [customerId]);

  function startValidate() {
    setForm({ outcome: "Successfully Recovered", executiveSummary: findings?.executive_summary ?? "", lessonsLearned: "" });
    setOpen(true);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createValidation(customerId, { ...form, validatedBy: user ?? null });
      setOpen(false);
      await reload();
    } catch { /* noop */ } finally { setBusy(false); }
  }

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  return (
    <section className="card detw-validation">
      <div className="ra-head">
        <h3>{t("rv.title")}</h3>
        {!open && <button className="primary sm" onClick={startValidate}>{t("rv.validate")}</button>}
      </div>

      {latest && !open && (
        <div className="rv-latest">
          <span className={`rv-outcome rv-outcome-${outcomeSlug(latest.outcome)}`}>{t(labelKey(latest.outcome) ?? "rv.outcome.monitoring")}</span>
          <span className="muted small">{latest.validatedBy ?? "—"} · {fmt(latest.validationDate)}</span>
          {latest.executiveSummary && <p className="muted small">{latest.executiveSummary}</p>}
          {latest.lessonsLearned && <p className="muted small"><b>{t("rv.f.lessons")}:</b> {latest.lessonsLearned}</p>}
        </div>
      )}
      {!latest && !open && <p className="muted small">{t("rv.empty")}</p>}

      {open && (
        <form className="ra-form" onSubmit={submit}>
          <label className="mp-field"><span>{t("rv.f.outcome")}</span>
            <select value={form.outcome} onChange={(e) => set({ outcome: e.target.value })}>
              {OUTCOME_OPTIONS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}
            </select>
          </label>
          <label className="mp-field"><span>{t("rv.f.summary")}</span>
            <textarea rows={2} value={form.executiveSummary} onChange={(e) => set({ executiveSummary: e.target.value })} />
          </label>
          <label className="mp-field"><span>{t("rv.f.lessons")}</span>
            <textarea rows={2} value={form.lessonsLearned} onChange={(e) => set({ lessonsLearned: e.target.value })} />
          </label>
          <div className="ra-form-actions">
            <button type="button" className="ghost-btn sm" onClick={() => setOpen(false)}>{t("mp.form.cancel")}</button>
            <button type="submit" className="primary sm" disabled={busy}>{t("rv.save")}</button>
          </div>
        </form>
      )}

      {history.length > 1 && (
        <ul className="ra-list rv-history">
          {history.slice(latest ? 1 : 0).map((v) => (
            <li key={v.id} className="ra-item">
              <div className="ra-item-main">
                <span className={`rv-outcome rv-outcome-${outcomeSlug(v.outcome)}`}>{t(labelKey(v.outcome) ?? "rv.outcome.monitoring")}</span>
                <span className="muted small">{v.validatedBy ?? "—"} · {fmt(v.validationDate)}</span>
              </div>
              {v.executiveSummary && <p className="muted small ra-desc">{v.executiveSummary}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
