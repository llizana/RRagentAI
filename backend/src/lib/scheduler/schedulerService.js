import { randomUUID } from "crypto";
import { listPrograms, getProgram } from "../monitoring/programService.js";
import { listCustomers, getHistory } from "../dataStore.js";
import { CustomerCHH } from "../../db/index.js";
import { evaluateIntelligence } from "../health/healthIntelligenceService.js";
import { analyzeCustomer } from "../agent.js";
import { startExecution, finishExecution, ExecutionStatus } from "./executionHistoryService.js";
import { registerActivity, ActivityCategory, ActivityStatus } from "../activity/activityService.js";
import { hasPending, process as processEvents, receive } from "../events/EventEngine.js";
import { fireMockCustomerListResponse, isMockEnabled } from "../mockEvents.js";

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

export const DEFAULT_TICK_MS = 5 * MINUTE;

/**
 * Evaluador por defecto:
 *   1. Si hay eventos pending → los procesa (EventEngine: bolsa nueva → CHH → bolsa procesada)
 *   2. Evaluación heurística inmediata (semáforo, sin LLM)
 *   3. Análisis IA en background (fire-and-forget)
 *
 * Si no hay eventos pending, omite al cliente — no gasta LLM sin motivo.
 */
async function defaultEvaluateCustomer(customerId) {
  if (!isRunning()) return false;

  const pending = await hasPending(customerId).catch(() => false);
  if (!pending) return false;

  if (!isRunning()) return false;

  await processEvents(customerId).catch(() => {});

  const result = evaluateIntelligence(customerId, "scheduler");
  if (!result) return false;

  // Registrar evento de evaluación para trazabilidad (lastEventId en la cola)
  receive({
    customer_id: customerId,
    type:        "bubu.customer_evaluated",
    source:      "BUBU_SCHEDULER",
    origin:      "bubu",
    status:      "processed",
    metrics:     { trigger: "scheduler" },
  }).catch(() => {});

  analyzeCustomer(customerId).catch(() => {});
  return true;
}

// Dependencias (inyectables). Por defecto se cablean a los módulos existentes.
const deps = {
  listActivePrograms: () => listPrograms().filter((p) => p.status === "active"),
  getProgramById: (id) => getProgram(id), // para disparo manual (cualquier estado)
  selectCustomers: async (program) => {
    const ct = program?.selectionCriteria?.customer_type;
    if (!ct) return listCustomers();
    const docs = await CustomerCHH.find({ customer_type: ct }, { customer_id: 1 }).lean();
    return docs.map((d) => d.customer_id);
  },
  evaluateCustomer: defaultEvaluateCustomer,
  // Registro de historial (inyectable; por defecto el executionHistoryService).
  startExecution,
  finishExecution,
  now: () => Date.now(),
};

// Estado del scheduler (singleton, como providers.js / dataStore.js).
const state = {
  timer:     null,
  startedAt: null,           // ISO de arranque (null si detenido)
  tickMs:    DEFAULT_TICK_MS,
  inFlight:  new Set(),      // programId en ejecución (anti-duplicado)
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

/**
 * Ejecuta un programa: selecciona clientes e invoca el motor por cada uno.
 * Aísla errores (por programa y por cliente) y previene ejecuciones duplicadas.
 * @returns {object} resumen de la ejecución (sin persistir; STORY-02).
 */
export async function executeProgram(program, trigger = "scheduler") {
  if (state.inFlight.has(program.id)) {
    return { programId: program.id, skipped: "already-running" };
  }
  state.inFlight.add(program.id);
  const execution = deps.startExecution({ programId: program.id, programName: program.name, trigger });
  let evaluated = 0;
  let updated = 0;
  let error = null;
  try {
    const customers = (await deps.selectCustomers(program)) ?? [];

    for (const customerId of customers) {
      evaluated += 1;
      try {
        if (await deps.evaluateCustomer(customerId)) updated += 1;
      } catch {
        // Un cliente que falla no detiene al resto.
      }
    }
  } catch (err) {
    error = err?.message ?? String(err);
  } finally {
    state.inFlight.delete(program.id);
  }
  const result = deps.finishExecution(execution.id, {
    status: error ? ExecutionStatus.FAILED : ExecutionStatus.COMPLETED,
    customersEvaluated: evaluated,
    customersUpdated: updated,
    error,
  });
  registerActivity({
    category: ActivityCategory.SCHEDULER,
    event: `Monitoring Program executed: ${program.name}`,
    description: error ? `Failed: ${error}` : `${evaluated} evaluated · ${updated} updated`,
    status: error ? ActivityStatus.FAILED : ActivityStatus.SUCCESS,
    source: "scheduler",
  });
  return result;
}

/**
 * Un ciclo del scheduler:
 *   1. Reúne los 3 requests al System Engine (uno por programa activo)
 *   2. El mock recibe los 3, elige UNO al azar y responde con 1 evento external
 *      → simula que SAP/CRM solo responde a uno de los requests por ciclo
 *   3. Todos los programas evalúan sus clientes con eventos pendientes
 */
export async function tick() {
  let programs;
  try {
    programs = deps.listActivePrograms() ?? [];
  } catch {
    return [];
  }

  // Paso 1: recopilar clientes por programa
  const requests = (
    await Promise.allSettled(
      programs.map(async (p) => ({ program: p, customers: await deps.selectCustomers(p) }))
    )
  ).flatMap((r) => (r.status === "fulfilled" && r.value.customers?.length ? [r.value] : []));

  if (!requests.length) return [];

  // Paso 2: UN solo evento request por beat con todos los programas en metrics
  const requestEventId = `EVT-${Date.now()}-${randomUUID().slice(0, 8)}`;
  const as_of_date = new Date().toISOString().slice(0, 10);

  await receive({
    customer_id: "SYSTEM",
    event_id_override: requestEventId,
    type:    "bubu.customer_list.requested",
    source:  "BUBU_SCHEDULER",
    origin:  "bubu",
    beat_id: requestEventId,   // el event_id del request ES el beat
    status:  "processed",
    metrics: {
      as_of_date,
      programs: requests.map((r) => ({ program: r.program.selectionCriteria?.customer_type?.toUpperCase() ?? r.program.name })),
    },
  }).catch(() => {});

  // Paso 3: respuesta mock → procesar clientes descubiertos via procesador dedicado
  if (isMockEnabled()) {
    const mockResult = await fireMockCustomerListResponse(requestEventId, requests).catch(() => null);
    if (mockResult?.responseEventId) {
      await processCustomerListResponse({ programs: mockResult.programs }, mockResult.responseEventId).catch(() => {});
    }
  }

  // Paso 3: ejecutar todos los programas (evalúan pendientes de sus clientes)
  const results = await Promise.allSettled(
    programs
      .filter((p) => !state.inFlight.has(p.id))
      .map((p) => executeProgram(p, "scheduler"))
  );
  return results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
}

/** Ejecuta un programa de inmediato (disparo manual), respetando anti-duplicado. */
export function runProgramNow(programId) {
  // Disparo manual: ejecuta cualquier programa existente por id (override admin).
  const program = deps.getProgramById(programId);
  if (!program) return null;
  return executeProgram(program, "manual");
}

/** Arranca el loop del scheduler. Idempotente. Dispara un tick inmediato. */
export function startScheduler() {
  if (state.timer) return false;
  state.startedAt = new Date(deps.now()).toISOString();
  state.timer = setInterval(tick, state.tickMs);
  if (typeof state.timer.unref === "function") state.timer.unref();
  tick().catch(() => {}); // tick inmediato al arrancar, sin esperar el primer intervalo
  return true;
}

/**
 * Cambia la frecuencia del heartbeat. Si el scheduler está corriendo,
 * reinicia el timer con el nuevo intervalo (sin perder el estado de inFlight).
 */
export function setTickMs(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return false;
  state.tickMs = ms;
  if (state.timer) {
    clearInterval(state.timer);
    state.timer = setInterval(tick, state.tickMs);
    if (typeof state.timer.unref === "function") state.timer.unref();
  }
  return true;
}

/** Detiene el loop del scheduler. Cancela in-flight para corte inmediato. */
export function stopScheduler() {
  if (!state.timer) return false;
  clearInterval(state.timer);
  state.timer = null;
  state.startedAt = null;
  state.inFlight.clear(); // permite que defaultEvaluateCustomer aborte via isRunning()
  return true;
}

/** Estado observable (para wiring/pruebas). */
export function getSchedulerState() {
  return {
    running:  isRunning(),
    tickMs:   state.tickMs,
    inFlight: [...state.inFlight],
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
    inFlight: [...state.inFlight], // programas ejecutándose ahora mismo (anillo "working" del avatar)
  };
}

/**
 * Procesa una respuesta bubu.customer_list.response:
 * por cada programa exitoso carga el CHH descubierto, evalúa heurística
 * e inicia análisis IA en background.
 * @param {object} metrics — metrics del evento response (con campo programs[])
 * @returns {Array} resultados por cliente
 */
export async function processCustomerListResponse(metrics, responseEventId) {
  const programs = metrics?.programs ?? [];
  const results = [];

  for (const prog of programs) {
    if (prog.status !== "SUCCESS") continue;
    const customer_id = prog.payload?.customer_id;
    if (!customer_id) continue;

    const chh = getHistory(customer_id);
    if (!chh) continue;

    const evaluated = !!evaluateIntelligence(customer_id, "scheduler");
    if (evaluated) analyzeCustomer(customer_id).catch(() => {});

    // Registrar evento procesado para trazabilidad (lastEventId en la cola)
    if (responseEventId) {
      await receive({
        customer_id,
        type:      "bubu.customer_evaluated",
        source:    "BUBU_SCHEDULER",
        origin:    "bubu",
        source_id: responseEventId,
        status:    "processed",
        metrics:   { program: prog.program },
      }).catch(() => {});
    }

    results.push({ customer_id, customer_name: chh.customer_name, program: prog.program, evaluated });
  }

  return results;
}

/** Reinicia el estado interno (solo para pruebas). */
export function __resetScheduler() {
  stopScheduler();
  state.startedAt = null;
  state.inFlight.clear();
  state.tickMs = DEFAULT_TICK_MS;
}
