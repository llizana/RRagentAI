import * as monitoring from "./monitoringConfigurationService.js";
import * as ai from "./aiConfigurationService.js";
import * as platform from "./platformConfigurationService.js";

/**
 * Platform Configuration Controller (EPIC-09 · STORY-04). Coordina los servicios
 * de configuración por dominio. Thin: valida nada por sí mismo, delega toda la
 * lógica/validación en los servicios. Respuestas estandarizadas; las
 * configuraciones inválidas devuelven 400 con la lista de errores sin persistir.
 */

// Envuelve un save: extrae { configuration, updatedBy } del body y mapea errores.
function handleSave(saveFn, req, res) {
  try {
    res.json(saveFn(req.body?.configuration, req.body?.updatedBy));
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message, errors: err.errors });
  }
}

// GET /configuration → resumen de todos los dominios (sin la config completa).
export function summary(_req, res) {
  const meta = (d) => ({ domain: d.domain, status: d.status, lastUpdated: d.lastUpdated, updatedBy: d.updatedBy });
  res.json({
    domains: [
      meta(monitoring.getMonitoringDomain()),
      meta(ai.getAIDomain()),
      meta(platform.getPlatformDomain()),
      meta(platform.getGeneralDomain()),
    ],
  });
}

// Monitoring
export const monitoringGet = (_req, res) => res.json(monitoring.getMonitoringDomain());
export const monitoringPut = (req, res) => handleSave(monitoring.saveMonitoringConfiguration, req, res);
export const monitoringReset = (_req, res) => res.json(monitoring.resetMonitoringConfiguration());

// AI
export const aiGet = (_req, res) => res.json(ai.getAIDomain());
export const aiPut = (req, res) => handleSave(ai.saveAIConfiguration, req, res);
export const aiReset = (_req, res) => res.json(ai.resetAIConfiguration());

// Platform
export const platformGet = (_req, res) => res.json(platform.getPlatformDomain());
export const platformPut = (req, res) => handleSave(platform.savePlatformConfiguration, req, res);

// General (solo lectura)
export const generalGet = (_req, res) => res.json(platform.getGeneralDomain());
