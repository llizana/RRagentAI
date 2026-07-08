import * as scheduler from "./schedulerService.js";
import * as history from "./executionHistoryService.js";
import { isMockEnabled, toggleMock as toggle } from "../mockEvents.js";
import { receive } from "../events/EventEngine.js";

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

/** POST /api/admin/scheduler/frequency → cambia el intervalo del heartbeat. Body: { tickMs }. */
export function setFrequency(req, res) {
  const { tickMs } = req.body ?? {};
  const ok = scheduler.setTickMs(tickMs);
  if (!ok) return res.status(400).json({ error: "tickMs inválido" });
  res.json(scheduler.getSchedulerStatus());
}

/** GET /api/admin/scheduler/mock → estado del mock. */
export function getMockStatus(_req, res) {
  res.json({ mockEnabled: isMockEnabled() });
}

/** POST /api/admin/scheduler/mock/toggle → activa/desactiva respuestas mock. */
export function toggleMock(_req, res) {
  const mockEnabled = toggle();
  res.json({ mockEnabled });
}

/** POST /api/admin/scheduler/tick → dispara un tick manualmente (dev/debug). */
export async function tick(_req, res) {
  try {
    const wasRunning = scheduler.isRunning();
    if (!wasRunning) scheduler.startScheduler(); // necesario para que isRunning() pase
    const results = await scheduler.tick();
    if (!wasRunning) scheduler.stopScheduler();
    const events = await import("../../db/index.js").then(({ CustomerEvent }) =>
      CustomerEvent.find({}, { event_id: 1, type: 1, origin: 1, source_id: 1, beat_id: 1, customer_id: 1 })
        .sort({ timestamp: -1 }).limit(10).lean()
    );
    res.json({ results, recent_events: events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * POST /api/admin/scheduler/response
 * Endpoint dedicado para procesar una respuesta bubu.customer_list.response.
 * Los sistemas externos (o el mock) POST aquí cuando tienen clientes listos.
 * Body: { source_id, status, programs: [{ program, status, customer_id, payload }] }
 */
export async function processResponse(req, res) {
  try {
    const { source_id, status, programs = [] } = req.body ?? {};

    // Guardar el evento en la cola para trazabilidad
    await receive({
      customer_id: "SYSTEM",
      type:        "bubu.customer_list.response",
      source:      req.body?.source ?? "EXTERNAL_SYSTEM",
      origin:      "external",
      source_id,
      status:      "processed",
      metrics:     { status, programs },
    });

    const results = await scheduler.processCustomerListResponse({ programs });
    res.json({ processed: results.length, results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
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
