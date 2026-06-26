import { request } from "../api.js";

/**
 * Cliente de Platform Health (EPIC-08). Solo lectura. Reutiliza `request()`.
 */
export const getPlatformHealth = () => request("/api/admin/platform-health");
export const getComponents = () => request("/api/admin/platform-health/components");
export const getComponent = (componentId) => request(`/api/admin/platform-health/components/${componentId}`);
export const getSummary = () => request("/api/admin/platform-health/summary");
