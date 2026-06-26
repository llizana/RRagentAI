import { Router } from "express";
import * as activities from "../lib/recovery/activityService.js";
import * as followUps from "../lib/recovery/followUpService.js";

/**
 * API de Recovery Activities (EPIC-06 · STORY-02). Montada en /api/recovery.
 * Controlador delgado: delega en activityService. Las actividades son
 * operativas; la Customer Health Intelligence permanece de solo lectura.
 */
const router = Router();

// GET /api/recovery/:customerId/activities → historial del cliente.
router.get("/:customerId/activities", (req, res) => {
  res.json(activities.listActivities(req.params.customerId));
});

// POST /api/recovery/:customerId/activities → crea una actividad.
router.post("/:customerId/activities", (req, res) => {
  try {
    res.status(201).json(activities.createActivity(req.params.customerId, req.body ?? {}));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/recovery/activities/:activityId → actualiza una actividad.
router.put("/activities/:activityId", (req, res) => {
  const updated = activities.updateActivity(req.params.activityId, req.body ?? {});
  if (!updated) return res.status(404).json({ error: "Activity not found" });
  res.json(updated);
});

// DELETE /api/recovery/activities/:activityId → elimina una actividad.
router.delete("/activities/:activityId", (req, res) => {
  if (!activities.deleteActivity(req.params.activityId)) return res.status(404).json({ error: "Activity not found" });
  res.status(204).end();
});

// --- Follow-ups (STORY-03) ---

// GET /api/recovery/:customerId/follow-ups → follow-ups del cliente.
router.get("/:customerId/follow-ups", (req, res) => {
  res.json(followUps.listFollowUps(req.params.customerId));
});

// POST /api/recovery/:customerId/follow-ups → crea un follow-up.
router.post("/:customerId/follow-ups", (req, res) => {
  try {
    res.status(201).json(followUps.createFollowUp(req.params.customerId, req.body ?? {}));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/recovery/follow-ups/:followUpId → actualiza un follow-up.
router.put("/follow-ups/:followUpId", (req, res) => {
  const updated = followUps.updateFollowUp(req.params.followUpId, req.body ?? {});
  if (!updated) return res.status(404).json({ error: "Follow-up not found" });
  res.json(updated);
});

// DELETE /api/recovery/follow-ups/:followUpId → elimina un follow-up.
router.delete("/follow-ups/:followUpId", (req, res) => {
  if (!followUps.deleteFollowUp(req.params.followUpId)) return res.status(404).json({ error: "Follow-up not found" });
  res.status(204).end();
});

export default router;
