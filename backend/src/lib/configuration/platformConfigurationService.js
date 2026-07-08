import { readDomain, writeDomain } from "./configStore.js";

/**
 * Platform & General Configuration (EPIC-09 · STORY-04).
 *
 * Platform: parámetros de plataforma, feature flags y logging (editable).
 * General: información de la aplicación (solo lectura). Reutiliza el
 * Configuration Repository. Sin lógica de negocio.
 */

const FILE = "platform-configuration.json";
const APP_VERSION = "1.0.0";

export const LOG_LEVELS = ["error", "warn", "info", "debug"];

export const DEFAULT_PLATFORM_CONFIG = Object.freeze({
  logging: { level: "info", retentionDays: 30, auditEnabled: true },
  featureFlags: { platformActivity: true, platformHealth: true, recovery: true, workQueue: true },
  runtime: { requestTimeoutSeconds: 30 },
});

const isInt = (n) => Number.isInteger(n);

export function validatePlatformConfiguration(cfg) {
  const errors = [];
  if (!cfg || typeof cfg !== "object") return ["configuration is required"];

  const l = cfg.logging ?? {};
  if (!LOG_LEVELS.includes(l.level)) errors.push(`logging.level must be one of: ${LOG_LEVELS.join(", ")}`);
  if (!isInt(l.retentionDays) || l.retentionDays <= 0) errors.push("logging.retentionDays must be greater than zero");
  if (typeof l.auditEnabled !== "boolean") errors.push("logging.auditEnabled must be a boolean");

  const f = cfg.featureFlags ?? {};
  for (const [k, v] of Object.entries(f)) if (typeof v !== "boolean") errors.push(`featureFlags.${k} must be a boolean`);

  const r = cfg.runtime ?? {};
  if (!isInt(r.requestTimeoutSeconds) || r.requestTimeoutSeconds <= 0) errors.push("runtime.requestTimeoutSeconds must be positive");

  return errors;
}

export function getPlatformConfiguration() {
  return readDomain(FILE, DEFAULT_PLATFORM_CONFIG).configuration;
}

export function getPlatformDomain() {
  const d = readDomain(FILE, DEFAULT_PLATFORM_CONFIG);
  const valid = validatePlatformConfiguration(d.configuration).length === 0;
  return {
    domain: "Platform",
    status: !d.saved ? "Requires Review" : valid ? "Configured" : "Incomplete",
    lastUpdated: d.lastUpdated,
    updatedBy: d.updatedBy,
    configuration: d.configuration,
  };
}

export function savePlatformConfiguration(cfg, updatedBy = "admin") {
  const errors = validatePlatformConfiguration(cfg);
  if (errors.length) throw Object.assign(new Error("Invalid platform configuration"), { status: 400, errors });
  writeDomain(FILE, cfg, updatedBy);
  return getPlatformDomain();
}

export function resetPlatformConfiguration(updatedBy = "system") {
  writeDomain(FILE, structuredClone(DEFAULT_PLATFORM_CONFIG), updatedBy);
  return getPlatformDomain();
}

/** Dominio General: información de la aplicación. Solo lectura. */
export function getGeneralDomain() {
  return {
    domain: "General",
    status: "Configured",
    lastUpdated: null,
    updatedBy: null,
    configuration: {
      application: "Renewal & Retention Agent",
      version: APP_VERSION,
      environment: process.env.NODE_ENV || "development",
    },
  };
}
