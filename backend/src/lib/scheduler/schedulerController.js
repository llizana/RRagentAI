import * as scheduler from "./schedulerService.js";
import * as history from "./executionHistoryService.js";

/**
 * Controlador del Scheduler (EPIC-03 · STORY-03).
 * Maneja HTTP (req/res, códigos de estado) y delega TODA la lógica en los
 * servicios. Sin lógica de negocio ni de scheduling aquí.
 */

/** GET /api/admin/scheduler → estado del scheduler. */
export function status(_req, res) {
  res.json(scheduler.getSchedulerStatus());
}

/** POST /api/admin/scheduler/start → arranca el scheduler si está detenido. */
export function start(_req, res) {
  const started = scheduler.startScheduler();
  res.json({ started, ...scheduler.getSchedulerStatus() });
}

/** POST /api/admin/scheduler/stop → detiene el scheduler. */
export function stop(_req, res) {
  const stopped = scheduler.stopScheduler();
  res.json({ stopped, ...scheduler.getSchedulerStatus() });
}

/** POST /api/admin/programs/:id/run → ejecución manual inmediata. */
export function runProgram(req, res) {
  const record = scheduler.runProgramNow(req.params.id);
  if (!record) return res.status(404).json({ error: "Program not found" });
  res.json(record);
}

/** GET /api/admin/executions → historial de ejecuciones (más recientes primero). */
export function listExecutions(_req, res) {
  res.json(history.listExecutions());
}

/** GET /api/admin/executions/:id → detalle de una ejecución. */
export function getExecution(req, res) {
  const record = history.getExecution(req.params.id);
  if (!record) return res.status(404).json({ error: "Execution not found" });
  res.json(record);
}
