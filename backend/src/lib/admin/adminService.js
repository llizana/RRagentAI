/**
 * Servicio administrativo del BUBU Operations Center (STORY-04).
 *
 * Capa de servicio: expone información de la plataforma (workspace, estado,
 * versión y entorno). Es la base que futuras stories extenderán con Monitoring
 * Programs, Scheduler, Platform Activity, Platform Health y Configuration.
 *
 * Sin lógica de negocio.
 */

// La versión del contrato de la API en esta fase es "MVP".
const VERSION = "MVP";

/** Información de la plataforma para el Operations Center. */
export function getPlatformInfo() {
  return {
    workspace: "BUBU Operations Center",
    status: "online",
    version: VERSION,
    environment: process.env.NODE_ENV || "development",
  };
}
