import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { listCustomers, getHealthRecord, getFindings, getHistory } from "../dataStore.js";
import { calculatePriority, rankQueue } from "./priorityEngine.js";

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
const deps = { listCustomers, getHealthRecord, getFindings, getHistory };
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

/** Mayor severidad presente en los riesgos de los findings (high > medium). */
function topSeverity(findings) {
  const risks = findings?.risk_summary ?? [];
  if (risks.some((r) => r.severity === "high")) return "high";
  if (risks.some((r) => r.severity === "medium")) return "medium";
  return null;
}

/** Contexto para el Priority Engine: Health Intelligence + perfil/contrato. */
function priorityContext(record, history, findings) {
  return {
    status: record.status,
    healthTrend: record.healthTrend ?? "stable",
    daysToRenewal: history?.domain_health?.provisioning?.days_to_renewal ?? null,
    tier: history?.customer_profile?.account_tier,
    annualValue: history?.current_contract?.annual_value,
    recommendationSeverity: topSeverity(findings),
  };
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
/** Entrada con prioridad operativa (STORY-02), preservando el estado previo. */
function buildEntryWithPriority(id, record, findings, history, previous) {
  const entry = buildQueueEntry(id, record, findings, previous);
  const { priority, priorityScore } = calculatePriority(priorityContext(record, history, findings));
  entry.priority = priority;
  entry.priorityScore = priorityScore;
  return entry;
}

export function generateQueue() {
  const existing = new Map(readQueueFile().map((e) => [e.customerId, e]));
  const entries = [];
  for (const id of deps.listCustomers()) {
    const record = deps.getHealthRecord(id);
    if (!isEligible(record)) continue; // sin intelligence o estable → fuera de la cola
    entries.push(buildEntryWithPriority(id, record, deps.getFindings(id), deps.getHistory(id), existing.get(id)));
  }
  return writeQueueFile(rankQueue(entries));
}

/** Alias semántico: la cola se regenera cuando cambia la intelligence. */
export const refreshQueue = generateQueue;

/**
 * Actualiza incrementalmente la entrada de UN cliente tras su evaluación
 * (STORY-05): la inserta/actualiza si es elegible, o la elimina si ya no
 * requiere atención (cliente recuperado). Reordena la cola. Evita regenerar
 * toda la cola en cada evaluación (rendimiento). Devuelve la entrada o null.
 */
export function refreshQueueEntry(customerId) {
  const queue = readQueueFile();
  const idx = queue.findIndex((e) => e.customerId === customerId);
  const record = deps.getHealthRecord(customerId);
  if (!isEligible(record)) {
    if (idx >= 0) { queue.splice(idx, 1); writeQueueFile(queue); } // recuperado → fuera (histórico preservado en el timeline)
    return null;
  }
  const entry = buildEntryWithPriority(customerId, record, deps.getFindings(customerId), deps.getHistory(customerId), queue[idx]);
  if (idx >= 0) queue[idx] = entry;
  else queue.push(entry);
  writeQueueFile(rankQueue(queue));
  return entry;
}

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

