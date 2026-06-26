import { listPrograms, getProgram } from "../monitoring/programService.js";
import { listCustomers } from "../dataStore.js";
import { evaluateIntelligence } from "../health/healthIntelligenceService.js";
import { startExecution, finishExecution, ExecutionStatus } from "./executionHistoryService.js";
import { registerActivity, ActivityCategory, ActivityStatus } from "../activity/activityService.js";

/**
 * Scheduler Service (EPIC-03 · STORY-01).
 *
 * Componente de ORQUESTACIÓN: decide CUÁNDO se ejecutan los Monitoring Programs
 * activos e invoca el Customer Health Engine existente. Nunca calcula health
 * score, findings ni recomendaciones — eso es responsabilidad de `analysis.js`.
 *
 * Sin persistencia de historial (STORY-02), sin API (STORY-03), sin retry. Los
 * fallos se aíslan por programa/cliente para no detener la plataforma.
 *
 * Las dependencias son inyectables (configureScheduler) para poder probar el
 * orquestador sin IA ni temporizadores reales, y para cambiar el evaluador (p.
 * ej. al agente IA) en el futuro sin tocar esta lógica.
 */

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Frecuencia del programa → intervalo mínimo entre ejecuciones (ms). */
const FREQUENCY_MS = Object.freeze({
  hourly: HOUR,
  daily: DAY,
  weekly: 7 * DAY,
  monthly: 30 * DAY,
});

export const DEFAULT_TICK_MS = MINUTE;

/**
 * Evaluador por defecto: ejecuta el pipeline determinista de Customer Health
 * Intelligence (record + detección de cambios + timeline + findings). Sin IA,
 * apto para la ejecución autónoma. La IA queda como mejora bajo demanda.
 */
function defaultEvaluateCustomer(customerId) {
  return evaluateIntelligence(customerId, "scheduler") !== null;
}

// Dependencias (inyectables). Por defecto se cablean a los módulos existentes.
const deps = {
  listActivePrograms: () => listPrograms().filter((p) => p.status === "active"),
  getProgramById: (id) => getProgram(id), // para disparo manual (cualquier estado)
  selectCustomers: (_program) => listCustomers(), // MVP: todos; filtrado por criterios → futuro.
  evaluateCustomer: defaultEvaluateCustomer,
  // Registro de historial (inyectable; por defecto el executionHistoryService).
  startExecution,
  finishExecution,
  now: () => Date.now(),
};

// Estado del scheduler (singleton, como providers.js / dataStore.js).
const state = {
  timer: null,
  startedAt: null,      // ISO de arranque del scheduler (null si detenido)
  tickMs: DEFAULT_TICK_MS,
  lastRunAt: new Map(), // programId -> timestamp de última ejecución
  inFlight: new Set(),  // programId actualmente en ejecución (anti-duplicado)
};

/** Sobrescribe dependencias/intervalo (DI para pruebas y wiring futuro). */
export function configureScheduler(overrides = {}) {
  const { intervalMs, ...depOverrides } = overrides;
  if (typeof intervalMs === "number") state.tickMs = intervalMs;
  Object.assign(deps, depOverrides);
}

export function isRunning() {
  return state.timer !== null;
}

/** ¿El programa está listo para ejecutarse según su frecuencia y última corrida? */
export function isProgramDue(program, now = deps.now()) {
  if (!program || program.status !== "active") return false;
  if (state.inFlight.has(program.id)) return false; // ya en ejecución
  const interval = FREQUENCY_MS[program.evaluationFrequency];
  if (!interval) return false; // frecuencia desconocida → no ejecutar
  const last = state.lastRunAt.get(program.id);
  if (last == null) return true; // nunca ejecutado → listo
  return now - last >= interval;
}

/**
 * Ejecuta un programa: selecciona clientes e invoca el motor por cada uno.
 * Aísla errores (por programa y por cliente) y previene ejecuciones duplicadas.
 * @returns {object} resumen de la ejecución (sin persistir; STORY-02).
 */
export function executeProgram(program, trigger = "scheduler") {
  if (state.inFlight.has(program.id)) {
    return { programId: program.id, skipped: "already-running" };
  }
  state.inFlight.add(program.id);
  // Registra el inicio (estado RUNNING) en el historial de ejecuciones.
  const execution = deps.startExecution({ programId: program.id, programName: program.name, trigger });
  let evaluated = 0;
  let updated = 0;
  let error = null;
  try {
    const customers = deps.selectCustomers(program) ?? [];
    for (const customerId of customers) {
      evaluated += 1;
      try {
        if (deps.evaluateCustomer(customerId)) updated += 1;
      } catch {
        // Un cliente que falla no detiene al resto.
      }
    }
  } catch (err) {
    error = err?.message ?? String(err);
  } finally {
    state.lastRunAt.set(program.id, deps.now());
    state.inFlight.delete(program.id);
  }
  // Cierra la ejecución (COMPLETED/FAILED): fija fin, duración y métricas.
  const result = deps.finishExecution(execution.id, {
    status: error ? ExecutionStatus.FAILED : ExecutionStatus.COMPLETED,
    customersEvaluated: evaluated,
    customersUpdated: updated,
    error,
  });
  // EPIC-07: emite un evento de actividad de plataforma (observabilidad).
  registerActivity({
    category: ActivityCategory.SCHEDULER,
    event: `Monitoring Program executed: ${program.name}`,
    description: error ? `Failed: ${error}` : `${evaluated} evaluated · ${updated} updated`,
    status: error ? ActivityStatus.FAILED : ActivityStatus.SUCCESS,
    source: "scheduler",
  });
  return result;
}

/** Un ciclo del scheduler: ejecuta los programas activos que estén listos. */
export function tick() {
  const results = [];
  let programs;
  try {
    programs = deps.listActivePrograms() ?? [];
  } catch {
    return results; // un fallo cargando programas no debe tumbar el loop
  }
  const now = deps.now();
  for (const program of programs) {
    if (!isProgramDue(program, now)) continue;
    try {
      results.push(executeProgram(program, "scheduler"));
    } catch {
      // El fallo de un programa no detiene a los demás.
    }
  }
  return results;
}

/** Ejecuta un programa de inmediato (disparo manual), respetando anti-duplicado. */
export function runProgramNow(programId) {
  // Disparo manual: ejecuta cualquier programa existente por id (override admin).
  const program = deps.getProgramById(programId);
  if (!program) return null;
  return executeProgram(program, "manual");
}

/** Arranca el loop del scheduler. Idempotente. */
export function startScheduler() {
  if (state.timer) return false;
  state.startedAt = new Date(deps.now()).toISOString();
  state.timer = setInterval(tick, state.tickMs);
  if (typeof state.timer.unref === "function") state.timer.unref(); // no impedir el cierre del proceso
  return true;
}

/** Detiene el loop del scheduler. */
export function stopScheduler() {
  if (!state.timer) return false;
  clearInterval(state.timer);
  state.timer = null;
  state.startedAt = null;
  return true;
}

/** Estado observable (para wiring/pruebas). */
export function getSchedulerState() {
  return {
    running: isRunning(),
    tickMs: state.tickMs,
    inFlight: [...state.inFlight],
    lastRunAt: Object.fromEntries(state.lastRunAt),
  };
}

/**
 * Estado administrativo del scheduler (para la API): si corre, desde cuándo,
 * próxima ejecución aproximada (siguiente tick) y número de programas activos.
 */
export function getSchedulerStatus() {
  const running = isRunning();
  let activePrograms = 0;
  try {
    activePrograms = (deps.listActivePrograms() ?? []).length;
  } catch {
    activePrograms = 0;
  }
  return {
    running,
    runningSince: state.startedAt,
    tickMs: state.tickMs,
    nextExecution: running ? new Date(deps.now() + state.tickMs).toISOString() : null,
    activePrograms,
  };
}

/** Reinicia el estado interno (solo para pruebas). */
export function __resetScheduler() {
  stopScheduler();
  state.startedAt = null;
  state.lastRunAt.clear();
  state.inFlight.clear();
  state.tickMs = DEFAULT_TICK_MS;
}
