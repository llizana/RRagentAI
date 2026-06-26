import * as service from "./platformHealthService.js";

/**
 * Platform Health Controller (EPIC-08 · STORY-03). Orquesta HTTP (req/res) y
 * delega en platformHealthService. Solo lectura: nunca modifica el estado de la
 * plataforma. La lógica de evaluación vive en el servicio.
 */

// GET /api/admin/platform-health → estado global agregado.
export function overall(_req, res) {
  res.json(service.getPlatformHealth());
}

// GET /api/admin/platform-health/components → salud de todos los componentes.
export function components(_req, res) {
  res.json(service.listComponentHealth());
}

// GET /api/admin/platform-health/components/:componentId → detalle de un componente.
export function component(req, res) {
  const found = service.evaluateComponent(req.params.componentId);
  if (!found) return res.status(404).json({ error: "Component not found" });
  res.json(found);
}

// GET /api/admin/platform-health/summary → resumen para widgets del dashboard.
export function summary(_req, res) {
  res.json(service.getHealthSummary());
}
