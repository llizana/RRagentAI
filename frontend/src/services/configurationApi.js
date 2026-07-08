import { request } from "../api.js";

/**
 * Cliente de Platform Configuration (EPIC-09). Interfaz unificada por dominio.
 * Los PUT envían { configuration, updatedBy }; el reset es POST sin body.
 */
const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const getConfiguration = () => request("/api/admin/configuration");

export const getMonitoringConfiguration = () => request("/api/admin/configuration/monitoring");
export const saveMonitoringConfiguration = (configuration, updatedBy) =>
  request("/api/admin/configuration/monitoring", json("PUT", { configuration, updatedBy }));

export const getAIConfiguration = () => request("/api/admin/configuration/ai");
export const saveAIConfiguration = (configuration, updatedBy) =>
  request("/api/admin/configuration/ai", json("PUT", { configuration, updatedBy }));

export const getPlatformConfiguration = () => request("/api/admin/configuration/platform");
export const savePlatformConfiguration = (configuration, updatedBy) =>
  request("/api/admin/configuration/platform", json("PUT", { configuration, updatedBy }));

export const getGeneralConfiguration = () => request("/api/admin/configuration/general");

/** Restaura defaults de un dominio (monitoring | ai). */
export const resetConfiguration = (domain) =>
  request(`/api/admin/configuration/${domain}/reset`, { method: "POST" });
