import * as service from "./activityService.js";

/**
 * Platform Activity Controller (EPIC-07). Maneja HTTP (req/res) y delega en el
 * activityService. Solo lectura: nunca crea ni modifica eventos.
 */

// GET /api/admin/activity → lista filtrada + paginada.
export function list(req, res) {
  const { category, status, customerId, q, fromDate, toDate, page, pageSize } = req.query;
  res.json(service.listActivities({ category, status, customerId, q, fromDate, toDate, page, pageSize }));
}

// GET /api/admin/activity/recent → últimos eventos (STORY-03).
export function recent(req, res) {
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
  res.json(service.recentActivities(limit));
}

// GET /api/admin/activity/summary → agregados para el dashboard (STORY-03).
export function summary(_req, res) {
  res.json(service.activitySummary());
}

// GET /api/admin/activity/:id → detalle de un evento.
export function detail(req, res) {
  const activity = service.getActivity(req.params.id);
  if (!activity) return res.status(404).json({ error: "Activity not found" });
  res.json(activity);
}
