import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { listCustomers, getHealthRecord, getFindings } from "../dataStore.js";

/**
 * Operational Work Queue Service (EPIC-05 · STORY-01).
 *
 * Proyección operativa de la Customer Health Intelligence: transforma los
 * Customer Health Records existentes en una cola de trabajo para Customer
 * Success. NUNCA evalúa clientes ni genera recomendaciones: consume la
 * inteligencia ya generada (EPIC-04). Sin priorización (STORY-02) ni asignación
 * (STORY-03).
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "..", "..", "data");
const QUEUE_FILE = join(DATA_DIR, "work-queue.json");

/** Estado operativo de la entrada (no modifica la salud del cliente). */
export const QueueStatus = Object.freeze({
  NEW: "New",
  PENDING: "Pending",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
});

// Dependencias (inyectables para pruebas). Por defecto, el dataStore.
const deps = { listCustomers, getHealthRecord, getFindings };
export function configureQueue(overrides = {}) {
  Object.assign(deps, overrides);
}

function readQueueFile() {
  if (!existsSync(QUEUE_FILE)) return [];
  try {
    const arr = JSON.parse(readFileSync(QUEUE_FILE, "utf-8"));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeQueueFile(entries) {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(QUEUE_FILE, JSON.stringify(entries, null, 2));
  return entries;
}

/** Un cliente entra a la cola si su intelligence indica que requiere atención. */
function isEligible(record) {
  return !!record && (record.status !== "Stable" || record.healthTrend === "deteriorating");
}

/** Resumen de recomendación, reutilizando los findings ya generados. */
function recommendationSummary(findings) {
  return findings?.executive_summary ?? findings?.summary ?? findings?.recommendations?.immediate?.[0] ?? null;
}

/**
 * Construye una entrada de cola a partir del Health Record + findings.
 * Preserva el estado operativo de la entrada previa (si existía).
 * Función pura (sin IO).
 */
export function buildQueueEntry(customerId, record, findings, previous) {
  return {
    customerId,
    customerName: record.customerName,
    healthStatus: record.status,
    healthTrend: record.healthTrend ?? "stable",
    riskLevel: record.priority,
    recommendationSummary: recommendationSummary(findings),
    evaluationDate: record.evaluatedAt,
    queueStatus: previous?.queueStatus ?? QueueStatus.NEW,
  };
}

/**
 * (Re)genera la cola desde la Customer Health Intelligence actual:
 * incluye solo clientes elegibles, evita duplicados (uno por cliente),
 * preserva el estado operativo existente y elimina entradas obsoletas
 * (clientes recuperados que ya no son elegibles). Persiste y devuelve la cola.
 */
export function generateQueue() {
  const existing = new Map(readQueueFile().map((e) => [e.customerId, e]));
  const entries = [];
  for (const id of deps.listCustomers()) {
    const record = deps.getHealthRecord(id);
    if (!isEligible(record)) continue; // sin intelligence o estable → fuera de la cola
    entries.push(buildQueueEntry(id, record, deps.getFindings(id), existing.get(id)));
  }
  return writeQueueFile(entries);
}

/** Alias semántico: la cola se regenera cuando cambia la intelligence. */
export const refreshQueue = generateQueue;

/** Cola persistida actual. */
export function getQueue() {
  return readQueueFile();
}

/** Entrada de un cliente en la cola, o null. */
export function getQueueEntry(customerId) {
  return getQueue().find((e) => e.customerId === customerId) ?? null;
}

/** Sobrescribe la cola persistida (solo para pruebas / seed). */
export function __writeQueue(entries) {
  return writeQueueFile(entries);
}

