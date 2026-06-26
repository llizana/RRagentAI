import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { getSchedulerStatus } from "../scheduler/schedulerService.js";
import { getActiveProvider, getActiveInfo } from "../providers.js";
import { listAssignments } from "../workqueue/assignmentService.js";
import { listActivities as listRecoveryActivities } from "../recovery/activityService.js";
import { evaluateIntelligence } from "./healthIntelligenceService.js";

/**
 * Platform Health Service (EPIC-08 · STORY-02).
 *
 * Evalúa la salud OPERATIVA (no de negocio) de cada componente mayor de la
 * plataforma y agrega un estado global. Es un OBSERVADOR: nunca ejecuta lógica
 * de negocio ni recupera/repara nada. Sin persistencia: la salud se calcula de
 * forma dinámica y liviana reutilizando los servicios existentes.
 *
 * Las sondas (probes) reales se inyectan vía `deps` para poder simular fallos en
 * los tests (scheduler caído, proveedor sin configurar, storage inaccesible).
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "..", "..", "data");
const VERSION = "1.0.0";

export const HealthStatus = Object.freeze({
  HEALTHY: "Healthy",
  WARNING: "Warning",
  CRITICAL: "Critical",
  OFFLINE: "Offline",
});

// Severidad para agregar el estado global (mayor = peor).
const SEVERITY = { Healthy: 0, Warning: 1, Critical: 2, Offline: 3 };
const bySeverity = (a, b) => (SEVERITY[a] >= SEVERITY[b] ? a : b);
const statusFromSeverity = (n) => Object.keys(SEVERITY).find((k) => SEVERITY[k] === n) ?? HealthStatus.HEALTHY;

// Sondas reutilizan los servicios existentes; se pueden sustituir en tests.
const defaultDeps = {
  schedulerStatus: () => getSchedulerStatus(),
  activeProvider: () => getActiveProvider(),
  activeProviderInfo: () => getActiveInfo(),
  listAssignments: () => listAssignments(),
  recoveryProbe: () => listRecoveryActivities("__healthcheck__"),
  healthEngineReady: () => typeof evaluateIntelligence === "function",
  storageReady: () => existsSync(DATA_DIR),
};
let deps = { ...defaultDeps };

/** Inyecta sondas (para tests / escenarios de fallo). */
export function configurePlatformHealth(overrides = {}) {
  deps = { ...deps, ...overrides };
}
/** Restaura las sondas reales. */
export function __resetPlatformHealth() {
  deps = { ...defaultDeps };
}

// --- Evaluadores por componente -------------------------------------------
// Cada evaluador devuelve { status, description }. El timestamp y los campos
// lastSuccessful/lastFailed los añade `evaluateComponent`.

function evalScheduler() {
  try {
    const s = deps.schedulerStatus();
    if (s?.running) return { status: HealthStatus.HEALTHY, description: `Scheduler en ejecución · ${s.activePrograms ?? 0} programas activos.` };
    return { status: HealthStatus.WARNING, description: "Scheduler detenido (idle). No hay ejecuciones automáticas en curso." };
  } catch {
    return { status: HealthStatus.OFFLINE, description: "El scheduler no responde." };
  }
}

function evalHealthEngine() {
  try {
    return deps.healthEngineReady()
      ? { status: HealthStatus.HEALTHY, description: "Motor de Customer Health operativo." }
      : { status: HealthStatus.CRITICAL, description: "El motor de Customer Health no está disponible." };
  } catch {
    return { status: HealthStatus.CRITICAL, description: "El motor de Customer Health no está disponible." };
  }
}

function evalAiProvider() {
  try {
    const info = deps.activeProviderInfo();
    if (info?.id) return { status: HealthStatus.HEALTHY, description: `Proveedor activo: ${info.label} (${info.model}).` };
    return { status: HealthStatus.OFFLINE, description: "Ningún proveedor de IA está configurado." };
  } catch {
    return { status: HealthStatus.OFFLINE, description: "Ningún proveedor de IA está configurado." };
  }
}

function evalAiAgent() {
  try {
    return deps.activeProvider()
      ? { status: HealthStatus.HEALTHY, description: "Agente de IA disponible." }
      : { status: HealthStatus.WARNING, description: "El agente de IA opera de forma degradada: sin proveedor configurado." };
  } catch {
    return { status: HealthStatus.WARNING, description: "El agente de IA opera de forma degradada: sin proveedor configurado." };
  }
}

function evalWorkQueue() {
  try {
    deps.listAssignments();
    return { status: HealthStatus.HEALTHY, description: "Work Queue operativa." };
  } catch {
    return { status: HealthStatus.CRITICAL, description: "La Work Queue no responde." };
  }
}

function evalRecovery() {
  try {
    deps.recoveryProbe();
    return { status: HealthStatus.HEALTHY, description: "Servicios de Recovery operativos." };
  } catch {
    return { status: HealthStatus.CRITICAL, description: "Los servicios de Recovery no responden." };
  }
}

function evalStorage() {
  try {
    return deps.storageReady()
      ? { status: HealthStatus.HEALTHY, description: "Almacenamiento local accesible." }
      : { status: HealthStatus.CRITICAL, description: "El almacenamiento local no está accesible." };
  } catch {
    return { status: HealthStatus.CRITICAL, description: "El almacenamiento local no está accesible." };
  }
}

/**
 * Registro de componentes monitoreados. `required` indica si el componente es
 * crítico para que la plataforma se considere operativa (su caída arrastra el
 * estado global; un componente opcional caído solo degrada a Warning).
 */
const REGISTRY = [
  { id: "scheduler", component: "Monitoring Scheduler", required: true, evaluate: evalScheduler },
  { id: "health-engine", component: "Customer Health Engine", required: true, evaluate: evalHealthEngine },
  { id: "ai-agent", component: "AI Agent", required: false, evaluate: evalAiAgent },
  { id: "work-queue", component: "Operational Work Queue", required: true, evaluate: evalWorkQueue },
  { id: "recovery", component: "Recovery Services", required: true, evaluate: evalRecovery },
  { id: "storage", component: "Storage Repository", required: true, evaluate: evalStorage },
  { id: "ai-provider", component: "AI Provider", required: false, evaluate: evalAiProvider },
];

function evaluate(entry) {
  const now = new Date().toISOString();
  const { status, description } = entry.evaluate();
  const ok = status === HealthStatus.HEALTHY;
  return {
    id: entry.id,
    component: entry.component,
    status,
    version: VERSION,
    required: entry.required,
    lastCheck: now,
    lastSuccessfulCheck: ok ? now : null,
    lastFailedCheck: ok ? null : now,
    description,
  };
}

/** Salud de un componente por id, o null si no existe. */
export function evaluateComponent(id) {
  const entry = REGISTRY.find((e) => e.id === id);
  return entry ? evaluate(entry) : null;
}

/** Salud de todos los componentes monitoreados. */
export function listComponentHealth() {
  return REGISTRY.map(evaluate);
}

/**
 * Estado global de la plataforma. Reglas de agregación:
 * - Componentes `required`: su severidad se propaga completa (Offline > Critical > Warning).
 * - Componentes opcionales: una caída solo degrada el global a Warning como máximo
 *   (la plataforma sigue operando aunque la dependencia esté degradada).
 */
export function getPlatformHealth() {
  const components = listComponentHealth();
  const counts = { healthy: 0, warning: 0, critical: 0, offline: 0 };
  let requiredSeverity = 0;
  let optionalDegraded = false;
  for (const c of components) {
    counts[c.status.toLowerCase()] += 1;
    if (c.required) requiredSeverity = Math.max(requiredSeverity, SEVERITY[c.status]);
    else if (c.status !== HealthStatus.HEALTHY) optionalDegraded = true;
  }
  const overall = bySeverity(statusFromSeverity(requiredSeverity), optionalDegraded ? HealthStatus.WARNING : HealthStatus.HEALTHY);
  return {
    status: overall,
    lastCheck: new Date().toISOString(),
    components: components.length,
    healthy: counts.healthy,
    warning: counts.warning,
    critical: counts.critical,
    offline: counts.offline,
  };
}

/** Resumen para widgets del dashboard: estado global + conteos + componentes. */
export function getHealthSummary() {
  const overall = getPlatformHealth();
  return { ...overall, items: listComponentHealth() };
}
