import { useEffect, useState } from "react";
import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import ConfirmModal from "../../workspace/ConfirmModal.jsx";
import MonitoringProgramTable from "../../components/monitoring/MonitoringProgramTable.jsx";
import MonitoringProgramCard from "../../components/monitoring/MonitoringProgramCard.jsx";
import MonitoringProgramForm from "../../components/monitoring/MonitoringProgramForm.jsx";
import * as api from "../../services/programsApi.js";

/**
 * Página de Monitoring Programs (EPIC-02 · STORY-04).
 * Contenedor: gestiona el estado (lista, carga, error, formulario, borrado) y
 * consume la API REST. No duplica lógica de negocio: la validación es del
 * backend y sus mensajes se muestran en el formulario.
 */
export default function Monitoring() {
  const t = useT();
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null); // programa en edición o null (crear)
  const [formErrors, setFormErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [toDelete, setToDelete] = useState(null);

  async function reload() {
    setLoading(true);
    try {
      setPrograms(await api.listPrograms());
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { reload(); }, []);

  function openCreate() {
    setEditing(null);
    setFormErrors([]);
    setFormOpen(true);
  }
  function openEdit(program) {
    setEditing(program);
    setFormErrors([]);
    setFormOpen(true);
  }

  async function submitForm(data) {
    setSubmitting(true);
    setFormErrors([]);
    try {
      if (editing) await api.updateProgram(editing.id, data);
      else await api.createProgram(data);
      setFormOpen(false);
      setEditing(null);
      await reload();
    } catch (err) {
      setFormErrors(err.errors?.length ? err.errors : [err.message]);
    } finally {
      setSubmitting(false);
    }
  }

  // Activar / desactivar = actualizar el estado del programa.
  async function toggleStatus(program) {
    const status = program.status === "active" ? "inactive" : "active";
    try {
      await api.updateProgram(program.id, { status });
      await reload();
    } catch { /* noop: el estado se recargará */ }
  }

  async function confirmDelete() {
    const id = toDelete?.id;
    setToDelete(null);
    if (!id) return;
    try {
      await api.deleteProgram(id);
      await reload();
    } catch { /* noop */ }
  }

  return (
    <section className="opsc-page opsc-page-wide">
      <SectionHeader title={t("mp.title")} description={t("mp.subtitle")} />

      <div className="mp-toolbar">
        <button className="primary sm" onClick={openCreate}>{t("mp.new")}</button>
      </div>

      {loading && <p className="muted">{t("mp.loading")}</p>}
      {!loading && loadError && <p className="mp-error">{t("mp.error")}</p>}
      {!loading && !loadError && programs.length === 0 && <p className="muted">{t("mp.empty")}</p>}

      {!loading && !loadError && programs.length > 0 && (
        <>
          <div className="mp-table-wrap">
            <MonitoringProgramTable programs={programs} onEdit={openEdit} onToggleStatus={toggleStatus} onDelete={setToDelete} />
          </div>
          <div className="mp-cards">
            {programs.map((p) => (
              <MonitoringProgramCard key={p.id} program={p} onEdit={openEdit} onToggleStatus={toggleStatus} onDelete={setToDelete} />
            ))}
          </div>
        </>
      )}

      <MonitoringProgramForm
        open={formOpen}
        mode={editing ? "edit" : "create"}
        initial={editing}
        errors={formErrors}
        submitting={submitting}
        onSubmit={submitForm}
        onCancel={() => { setFormOpen(false); setEditing(null); }}
      />

      <ConfirmModal
        open={!!toDelete}
        title={t("mp.delete.title")}
        message={t("mp.delete.msg", { name: toDelete?.name ?? "" })}
        confirmLabel={t("mp.delete.confirm")}
        cancelLabel={t("mp.form.cancel")}
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
