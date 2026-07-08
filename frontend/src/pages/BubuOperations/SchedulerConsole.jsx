import { useEffect, useState, useCallback } from "react";
import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import SchedulerStatusCard from "../../components/scheduler/SchedulerStatusCard.jsx";
import SchedulerControls from "../../components/scheduler/SchedulerControls.jsx";
import ProgramExecutionTable from "../../components/scheduler/ProgramExecutionTable.jsx";
import ExecutionHistoryTable from "../../components/scheduler/ExecutionHistoryTable.jsx";
import ExecutionDetailsPanel from "../../components/scheduler/ExecutionDetailsPanel.jsx";
import * as scheduler from "../../services/schedulerApi.js";
import { listPrograms } from "../../services/programsApi.js";

const POLL_MS = 5000;

/**
 * Scheduler Console (EPIC-03 · STORY-04). Contenedor: consume la API del
 * scheduler, refresca en vivo (cada 5s) y permite controlar la ejecución.
 * Sin lógica de scheduling: solo presenta y dispara acciones administrativas.
 */
export default function SchedulerConsole() {
  const t = useT();
  const [status, setStatus] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [runningId, setRunningId] = useState(null);

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [st, progs, execs] = await Promise.all([
        scheduler.getSchedulerStatus(),
        listPrograms(),
        scheduler.listExecutions(),
      ]);
      setStatus(st);
      setPrograms(progs.filter((p) => p.status === "active"));
      setExecutions(execs);
      setError(false);
    } catch {
      if (!silent) setError(true);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => refresh({ silent: true }), POLL_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  async function start() { setBusy(true); try { await scheduler.startScheduler(); await refresh({ silent: true }); } catch { /* noop */ } finally { setBusy(false); } }
  async function stop() { setBusy(true); try { await scheduler.stopScheduler(); await refresh({ silent: true }); } catch { /* noop */ } finally { setBusy(false); } }

  async function runNow(id) {
    setRunningId(id);
    try { await scheduler.runProgram(id); await refresh({ silent: true }); }
    catch { /* noop */ }
    finally { setRunningId(null); }
  }

  async function selectExecution(id) {
    setSelectedId(id);
    try { setSelected(await scheduler.getExecution(id)); }
    catch { setSelected(executions.find((e) => e.id === id) ?? null); }
  }

  // Derivados (sin lógica de scheduling): última ejecución por programa y última exitosa.
  const lastByProgram = {};
  for (const e of executions) if (e.programId && !lastByProgram[e.programId]) lastByProgram[e.programId] = e;
  const lastSuccessful = executions.find((e) => e.status === "completed")?.startTime ?? null;

  return (
    <section className="opsc-page opsc-page-wide sc-page">
      <SectionHeader title={t("sc.title")} description={t("sc.subtitle")} />

      {loading && <p className="muted">{t("sc.loading")}</p>}
      {!loading && error && <p className="mp-error">{t("sc.error")}</p>}

      {!loading && !error && (
        <>
          <div className="sc-top">
            <SchedulerStatusCard status={status} lastSuccessful={lastSuccessful} />
            <SchedulerControls running={!!status?.running} busy={busy} onStart={start} onStop={stop} onRefresh={() => refresh()} />
          </div>

          <section className="sc-section">
            <h2 className="sc-h2">{t("sc.programs.title")}</h2>
            <ProgramExecutionTable programs={programs} lastByProgram={lastByProgram} runningId={runningId} onRunNow={runNow} />
          </section>

          <section className="sc-section">
            <h2 className="sc-h2">{t("sc.exec.title")}</h2>
            <div className="sc-split">
              <div className="sc-split-list">
                <ExecutionHistoryTable executions={executions} selectedId={selectedId} onSelect={selectExecution} />
              </div>
              <ExecutionDetailsPanel execution={selected} />
            </div>
          </section>
        </>
      )}
    </section>
  );
}
