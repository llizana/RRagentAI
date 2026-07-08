import { request } from "../api.js";

/**
 * Servicio del frontend para la API administrativa del BUBU Operations Center
 * (STORY-04). Reutiliza el helper `request()` (mismo manejo de errores que el
 * resto de la app). Aún sin integración en páginas; futuras stories lo usarán.
 */
export const getPlatformInfo = () => request("/api/admin");
