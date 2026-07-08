import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import SearchBar from "../../components/workqueue/SearchBar.jsx";
import QueueFilters from "../../components/workqueue/QueueFilters.jsx";
import WorkQueueTable from "../../components/workqueue/WorkQueueTable.jsx";
import * as api from "../../services/workQueueApi.js";

const PRIORITY_FILTERS = { alta: ["critical", "high"], media: ["medium"], baja: ["low"] };

/**
 * Operational Work Queue Workspace (EPIC-05 · STORY-04).
 * Consume el work queue priorizado y permite asignar/reasignar y navegar al
 * cliente. No recalcula Customer Health: solo consume la intelligence.
 */
export default function OperationalWorkQueue() {
  const t = useT();
  const navigate = useNavigate();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [assignTarget, setAssignTarget] = useState(null);
  const [execInput, setExecInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function reload() {
    setLoading(true);
    try {
      setEntries(await api.getWorkQueue());
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { reload(); }, []);

  const isAssigned = (e) => !!(e.assignedExecutive || e.portfolioOwner);

  const filtered = entries.filter((e) => {
    if (filter === "assigned" && !isAssigned(e)) return false;
    if (filter === "unassigned" && isAssigned(e)) return false;
    if (PRIORITY_FILTERS[filter] && !PRIORITY_FILTERS[filter].includes(String(e.priority).toLowerCase())) return false;
    const q = search.trim().toLowerCase();
    if (q && !`${e.customerName} ${e.customerId}`.toLowerCase().includes(q)) return false;
    return true;
  });

  // Navegación al Customer Success Workspace (deep-link a detalle / chat).
  const openCustomer = (entry, view) =>
    navigate("/", { state: { openCustomer: { id: entry.customerId, name: entry.customerName, view } } });

  function openAssign(entry) {
    setAssignTarget(entry);
    setExecInput(entry.assignedExecutive ?? "");
  }

  async function submitAssign(e) {
    e.preventDefault();
    const executive = execInput.trim();
    if (!executive) return;
    setSubmitting(true);
    try {
      if (assignTarget.assignedExecutive) await api.reassignCustomer(assignTarget.customerId, executive);
      else await api.assignCustomer(assignTarget.customerId, executive);
      setAssignTarget(null);
      setExecInput("");
      await reload();
    } catch { /* noop */ } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="opsc-page opsc-page-wide wq-page">
      <SectionHeader title={t("wq.title")} description={t("wq.subtitle")} />

      <div className="wq-toolbar">
        <SearchBar value={search} onChange={setSearch} />
        <button className="ghost-btn sm" onClick={reload} disabled={loading}>{t("wq.refresh")}</button>
      </div>
      <QueueFilters active={filter} onChange={setFilter} />

      {loading && <p className="muted">{t("wq.loading")}</p>}
      {!loading && error && <p className="mp-error">{t("wq.error")}</p>}
      {!loading && !error && filtered.length === 0 && <p className="muted">{t("wq.empty")}</p>}
      {!loading && !error && filtered.length > 0 && (
        <div className="wq-table-wrap">
          <WorkQueueTable
            entries={filtered}
            onView={(e) => openCustomer(e, "detail")}
            onChat={(e) => openCustomer(e, "chat")}
            onAssign={openAssign}
          />
        </div>
      )}

      {assignTarget && (
        <div className="modal-backdrop" onMouseDown={() => setAssignTarget(null)}>
          <form className="modal wq-assign" onMouseDown={(ev) => ev.stopPropagation()} onSubmit={submitAssign}>
            <h3 className="modal-title">{t(assignTarget.assignedExecutive ? "wq.assign.reassign_title" : "wq.assign.title")}</h3>
            <p className="muted small">{assignTarget.customerName}</p>
            <label className="mp-field">
              <span>{t("wq.assign.exec")}</span>
              <input value={execInput} onChange={(ev) => setExecInput(ev.target.value)} autoFocus />
            </label>
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={() => setAssignTarget(null)}>{t("mp.form.cancel")}</button>
              <button type="submit" className="primary sm" disabled={submitting || !execInput.trim()}>{t(submitting ? "mp.form.saving" : "wq.assign.submit")}</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
