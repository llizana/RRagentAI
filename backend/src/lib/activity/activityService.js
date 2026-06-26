import { randomUUID } from "node:crypto";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

/**
 * Platform Activity Service (EPIC-07 · STORY-01).
 *
 * Bitácora operativa (audit trail) de la actividad autónoma de BUBU. Es un
 * OBSERVADOR: registra eventos que producen otros componentes (scheduler, motor
 * de salud, work queue, recovery). Nunca ejecuta lógica de negocio. Persistencia
 * en un único JSON (mismo patrón del proyecto), acotada a los últimos N eventos.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_FILE = join(__dirname, "..", "..", "..", "data", "platform-activity.json");
const MAX = 2000; // bitácora acotada

// Path del JSON. Override por env (PLATFORM_ACTIVITY_FILE) para aislar los tests
// y no contaminar la bitácora real. Se resuelve por llamada, no al importar.
const filePath = () => process.env.PLATFORM_ACTIVITY_FILE || DEFAULT_FILE;

export const ActivityCategory = Object.freeze({
  MONITORING: "Monitoring",
  SCHEDULER: "Scheduler",
  CUSTOMER_HEALTH: "Customer Health",
  FINDINGS: "Findings",
  RECOMMENDATIONS: "Recommendations",
  WORK_QUEUE: "Work Queue",
  RECOVERY: "Recovery",
  SYSTEM: "System",
});

export const ActivityStatus = Object.freeze({
  SUCCESS: "Success",
  FAILED: "Failed",
  INFO: "Info",
});

function read() {
  const FILE = filePath();
  if (!existsSync(FILE)) return [];
  try {
    const arr = JSON.parse(readFileSync(FILE, "utf-8"));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function write(list) {
  const FILE = filePath();
  const dir = dirname(FILE);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(FILE, JSON.stringify(list, null, 2));
  return list;
}

/**
 * Registra un evento de actividad de plataforma. Tolerante a fallos: nunca
 * interrumpe la operación que lo origina.
 * @returns {object|null} el evento creado.
 */
export function registerActivity({ category, event, description, customerId, customerName, status, source } = {}) {
  try {
    const record = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      category: category ?? ActivityCategory.SYSTEM,
      event: event ?? "",
      description: description ?? "",
      customerId: customerId ?? null,
      customerName: customerName ?? null,
      status: status ?? ActivityStatus.INFO,
      source: source ?? null,
    };
    let list = read();
    list.push(record);
    if (list.length > MAX) list = list.slice(-MAX);
    write(list);
    return record;
  } catch {
    return null; // la observabilidad nunca debe romper la operación
  }
}

const matches = (a, { category, status, customerId, q, fromDate, toDate }) => {
  if (category && a.category !== category) return false;
  if (status && a.status !== status) return false;
  if (customerId && a.customerId !== customerId) return false;
  if (fromDate && String(a.timestamp) < fromDate) return false;
  if (toDate && String(a.timestamp) > toDate) return false;
  if (q) {
    const hay = `${a.event} ${a.description} ${a.customerName ?? ""} ${a.customerId ?? ""}`.toLowerCase();
    if (!hay.includes(String(q).toLowerCase())) return false;
  }
  return true;
};

/**
 * Lista actividades (más recientes primero) con filtros y paginación.
 * @returns {{items:object[], total:number, page:number, pageSize:number}}
 */
export function listActivities(opts = {}) {
  const page = Math.max(1, Number(opts.page) || 1);
  const pageSize = Math.min(500, Math.max(1, Number(opts.pageSize) || 50));
  const filtered = read().filter((a) => matches(a, opts)).reverse();
  const start = (page - 1) * pageSize;
  return { items: filtered.slice(start, start + pageSize), total: filtered.length, page, pageSize };
}

export function getActivity(id) {
  return read().find((a) => a.id === id) ?? null;
}

/** Últimos N eventos (más recientes primero). */
export function recentActivities(limit = 50) {
  return read().slice(-Math.max(1, limit)).reverse();
}

/** Resumen agregado para el dashboard (todas las agregaciones en backend). */
export function activitySummary() {
  const all = read();
  const today = new Date().toISOString().slice(0, 10);
  const byCategory = {};
  for (const a of all) byCategory[a.category] = (byCategory[a.category] ?? 0) + 1;
  const scheduler = all.filter((a) => a.category === ActivityCategory.SCHEDULER);
  const lastScheduler = scheduler.length ? scheduler[scheduler.length - 1] : null;
  return {
    total: all.length,
    today: all.filter((a) => String(a.timestamp).slice(0, 10) === today).length,
    failed: all.filter((a) => a.status === ActivityStatus.FAILED).length,
    activeComponents: new Set(all.map((a) => a.source).filter(Boolean)).size,
    byCategory,
    lastScheduler: lastScheduler ? { timestamp: lastScheduler.timestamp, status: lastScheduler.status, event: lastScheduler.event } : null,
    recentFailures: all.filter((a) => a.status === ActivityStatus.FAILED).slice(-5).reverse(),
  };
}

/** Limpia la bitácora (solo para pruebas). */
export function __resetActivity() {
  write([]);
}
