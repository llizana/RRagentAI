import { Router } from "express";
import { getQueue, generateQueue } from "../lib/workqueue/queueService.js";
import * as assignments from "../lib/workqueue/assignmentService.js";
import { getAssignment as getPortfolioOwner } from "../lib/dataStore.js";
import { CustomerEvent } from "../db/index.js";

/**
 * API del Operational Work Queue (EPIC-05 · STORY-03). Montada en /api/admin.
 * Controlador delgado: delega en los servicios. La asignación es operativa;
 * la Customer Health Intelligence permanece de solo lectura.
 */
const router = Router();

// GET /api/admin/work-queue → cola priorizada + dos niveles de asignación:
//   assignedExecutive/assignmentStatus = asignación formal del admin (queue-assignments.json)
//   portfolioOwner = usuario que tomó el cliente desde su portafolio (assignments.json)
router.get("/work-queue", async (_req, res) => {
  const base = getQueue();

  // Último evento procesado por cliente (un solo query agregado)
  const customerIds = base.map((e) => e.customerId);
  const latestEvents = await CustomerEvent.aggregate([
    { $match: { customer_id: { $in: customerIds }, status: "processed" } },
    { $sort:  { processed_at: -1 } },
    { $group: { _id: "$customer_id", event_id: { $first: "$event_id" } } },
  ]).then((rows) => Object.fromEntries(rows.map((r) => [r._id, r.event_id])))
    .catch(() => ({}));

  const queue = base.map((entry) => {
    const a = assignments.getAssignment(entry.customerId);
    return {
      ...entry,
      lastEventId:      latestEvents[entry.customerId] ?? null,
      assignedExecutive: a?.executive ?? null,
      assignmentStatus: a?.assignmentStatus ?? assignments.AssignmentStatus.UNASSIGNED,
      portfolioOwner:   getPortfolioOwner(entry.customerId) ?? null,
    };
  });
  res.json(queue);
});

// POST /api/admin/work-queue/refresh → regenera la cola desde la health intelligence persistida.
router.post("/work-queue/refresh", (_req, res) => {
  const queue = generateQueue();
  res.json({ count: queue.length });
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
