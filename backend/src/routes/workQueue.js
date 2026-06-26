import { Router } from "express";
import { getQueue } from "../lib/workqueue/queueService.js";
import * as assignments from "../lib/workqueue/assignmentService.js";

/**
 * API del Operational Work Queue (EPIC-05 · STORY-03). Montada en /api/admin.
 * Controlador delgado: delega en los servicios. La asignación es operativa;
 * la Customer Health Intelligence permanece de solo lectura.
 */
const router = Router();

// GET /api/admin/work-queue → cola priorizada + estado de asignación.
router.get("/work-queue", (_req, res) => {
  const queue = getQueue().map((entry) => {
    const a = assignments.getAssignment(entry.customerId);
    return { ...entry, assignedExecutive: a?.executive ?? null, assignmentStatus: a?.assignmentStatus ?? assignments.AssignmentStatus.UNASSIGNED };
  });
  res.json(queue);
});

// POST /api/admin/work-queue/:customerId/assign → asigna un ejecutivo.
router.post("/work-queue/:customerId/assign", (req, res) => {
  const executive = String(req.body?.executive ?? "").trim();
  if (!executive) return res.status(400).json({ error: "executive is required" });
  res.status(201).json(assignments.assign(req.params.customerId, executive));
});

// PUT /api/admin/work-queue/:customerId/reassign → reasigna a otro ejecutivo.
router.put("/work-queue/:customerId/reassign", (req, res) => {
  const executive = String(req.body?.executive ?? "").trim();
  if (!executive) return res.status(400).json({ error: "executive is required" });
  const record = assignments.reassign(req.params.customerId, executive);
  if (!record) return res.status(404).json({ error: "No active assignment to reassign" });
  res.json(record);
});

// GET /api/admin/assignments → todas las asignaciones (con historial).
router.get("/assignments", (_req, res) => res.json(assignments.listAssignments()));

export default router;
