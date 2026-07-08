import { randomUUID } from "node:crypto";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

/**
 * Execution History Service (EPIC-03 · STORY-02).
 *
 * Registro operativo (log) de cada ejecución de un Monitoring Program: qué se
 * ejecutó, cuándo, cuánto duró y con qué resultado. Es solo observabilidad /
 * auditoría — NUNCA influye en el cálculo de Customer Health.
 *
 * Persistencia en un único JSON (mismos patrones que dataStore.js /
 * monitoringRepository.js); interfaz estable para migrar a una BD en el futuro.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "..", "..", "data");
const HISTORY_FILE = join(DATA_DIR, "execution-history.json");

/** Estados del ciclo de vida de una ejecución. */
export const ExecutionStatus = Object.freeze({
  PENDING: "pending",
  RUNNING: "running",
  COMPLETED: "completed",
  FAILED: "failed",
  CANCELLED: "cancelled",
});

/** Origen del disparo de la ejecución. */
export const TriggerSource = Object.freeze({
  SCHEDULER: "scheduler",
  MANUAL: "manual",
  STARTUP: "system-startup",
});

/** @type {Map<string, object>} id -> registro de ejecución. */
const executions = new Map();

function persist() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(HISTORY_FILE, JSON.stringify([...executions.values()], null, 2));
}

/** Carga el historial desde disco. Seguro de llamar varias veces. */
export function loadExecutions() {
  executions.clear();
  if (existsSync(HISTORY_FILE)) {
    try {
      const arr = JSON.parse(readFileSync(HISTORY_FILE, "utf-8"));
      if (Array.isArray(arr)) for (const r of arr) if (r && r.id) executions.set(r.id, r);
    } catch { /* archivo corrupto: se ignora */ }
  }
  return executions.size;
}

/** Todas las ejecuciones, de la más reciente a la más antigua. */
export function listExecutions() {
  return [...executions.values()].sort((a, b) => String(b.startTime).localeCompare(String(a.startTime)));
}

/** Una ejecución por id, o null. */
export function getExecution(id) {
  return executions.get(id) ?? null;
}

/**
 * Registra el inicio de una ejecución (estado RUNNING) y la persiste.
 * @returns {object} el registro creado.
 */
export function startExecution({ programId, programName, trigger = TriggerSource.SCHEDULER }) {
  const record = {
    id: randomUUID(),
    programId: programId ?? null,
    programName: programName ?? null,
    trigger,
    status: ExecutionStatus.RUNNING,
    startTime: new Date().toISOString(),
    endTime: null,
    durationMs: null,
    customersEvaluated: 0,
    customersUpdated: 0,
    error: null,
  };
  executions.set(record.id, record);
  persist();
  return record;
}

/**
 * Cierra una ejecución: fija fin, calcula duración, actualiza estado/métricas y
 * persiste. Si no encuentra el id, no hace nada y devuelve null.
 * @param {string} id
 * @param {{status?:string, customersEvaluated?:number, customersUpdated?:number, error?:string|null}} data
 * @returns {object|null}
 */
export function finishExecution(id, { status = ExecutionStatus.COMPLETED, customersEvaluated = 0, customersUpdated = 0, error = null } = {}) {
  const record = executions.get(id);
  if (!record) return null;
  const endTime = new Date().toISOString();
  record.endTime = endTime;
  record.durationMs = new Date(endTime).getTime() - new Date(record.startTime).getTime();
  record.status = status;
  record.customersEvaluated = customersEvaluated;
  record.customersUpdated = customersUpdated;
  record.error = error;
  persist();
  return record;
}

/** Limpia el historial en memoria y en disco (solo para pruebas). */
export function __resetHistory() {
  executions.clear();
  persist();
}
