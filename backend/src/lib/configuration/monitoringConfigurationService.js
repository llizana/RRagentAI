import { readDomain, writeDomain } from "./configStore.js";

/**
 * Monitoring Configuration Service (EPIC-09 · STORY-02).
 *
 * Gestiona la configuración operativa del monitoreo (scheduler, programas y
 * políticas de evaluación). Solo gestiona configuración: NO ejecuta programas.
 * Valida antes de persistir; los cambios aplican a ejecuciones futuras sin
 * interrumpir procesos en curso. Persistencia vía Configuration Repository.
 */

const FILE = "monitoring-configuration.json";
const PRIORITIES = ["low", "medium", "high"];

export const DEFAULT_MONITORING_CONFIG = Object.freeze({
  scheduler: { enabled: true, intervalMinutes: 60, maxConcurrent: 3, retryAttempts: 1, executionTimeoutSeconds: 120 },
  programs: { defaultFrequencyMinutes: 1440, maxCustomersPerExecution: 100, defaultPriority: "medium" },
  evaluationPolicies: { healthThresholds: { critical: 40, warning: 70 }, trendWindowDays: 30, recommendationsEnabled: true },
});

const isInt = (n) => Number.isInteger(n);

/**
 * Valida la configuración de monitoreo. Devuelve una lista de errores (vacía si
 * es válida). No persiste nada.
 */
export function validateMonitoringConfiguration(cfg) {
  const errors = [];
  if (!cfg || typeof cfg !== "object") return ["configuration is required"];

  const s = cfg.scheduler ?? {};
  if (typeof s.enabled !== "boolean") errors.push("scheduler.enabled must be a boolean");
  if (!isInt(s.intervalMinutes) || s.intervalMinutes <= 0) errors.push("scheduler.intervalMinutes must be greater than zero");
  if (!isInt(s.maxConcurrent) || s.maxConcurrent < 1) errors.push("scheduler.maxConcurrent must be at least 1");
  if (!isInt(s.retryAttempts) || s.retryAttempts < 0) errors.push("scheduler.retryAttempts cannot be negative");
  if (!isInt(s.executionTimeoutSeconds) || s.executionTimeoutSeconds <= 0) errors.push("scheduler.executionTimeoutSeconds must be positive");

  const p = cfg.programs ?? {};
  if (!isInt(p.defaultFrequencyMinutes) || p.defaultFrequencyMinutes <= 0) errors.push("programs.defaultFrequencyMinutes must be greater than zero");
  if (!isInt(p.maxCustomersPerExecution) || p.maxCustomersPerExecution < 1) errors.push("programs.maxCustomersPerExecution must be at least 1");
  if (!PRIORITIES.includes(p.defaultPriority)) errors.push(`programs.defaultPriority must be one of: ${PRIORITIES.join(", ")}`);

  const ep = cfg.evaluationPolicies ?? {};
  const th = ep.healthThresholds ?? {};
  if (!isInt(th.critical) || th.critical < 0 || th.critical > 100) errors.push("evaluationPolicies.healthThresholds.critical must be between 0 and 100");
  if (!isInt(th.warning) || th.warning < 0 || th.warning > 100) errors.push("evaluationPolicies.healthThresholds.warning must be between 0 and 100");
  if (isInt(th.critical) && isInt(th.warning) && th.critical >= th.warning) errors.push("evaluationPolicies.healthThresholds: critical must be lower than warning (thresholds cannot overlap)");
  if (!isInt(ep.trendWindowDays) || ep.trendWindowDays <= 0) errors.push("evaluationPolicies.trendWindowDays must be greater than zero");
  if (typeof ep.recommendationsEnabled !== "boolean") errors.push("evaluationPolicies.recommendationsEnabled must be a boolean");

  return errors;
}

/** Configuración efectiva (defaults + persistida). */
export function getMonitoringConfiguration() {
  return readDomain(FILE, DEFAULT_MONITORING_CONFIG).configuration;
}

/** Dominio completo para la API (estado + metadatos + configuración). */
export function getMonitoringDomain() {
  const d = readDomain(FILE, DEFAULT_MONITORING_CONFIG);
  const valid = validateMonitoringConfiguration(d.configuration).length === 0;
  return {
    domain: "Monitoring",
    status: !d.saved ? "Requires Review" : valid ? "Configured" : "Incomplete",
    lastUpdated: d.lastUpdated,
    updatedBy: d.updatedBy,
    configuration: d.configuration,
  };
}

/**
 * Valida y persiste la configuración de monitoreo. Lanza un error con `.status`
 * 400 y `.errors` si es inválida (no persiste nada en ese caso).
 */
export function saveMonitoringConfiguration(cfg, updatedBy = "admin") {
  const errors = validateMonitoringConfiguration(cfg);
  if (errors.length) throw Object.assign(new Error("Invalid monitoring configuration"), { status: 400, errors });
  writeDomain(FILE, cfg, updatedBy);
  return getMonitoringDomain();
}

/** Restaura los valores por defecto y los persiste. */
export function resetMonitoringConfiguration(updatedBy = "system") {
  writeDomain(FILE, structuredClone(DEFAULT_MONITORING_CONFIG), updatedBy);
  return getMonitoringDomain();
}
