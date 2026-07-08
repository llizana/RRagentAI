import { Router } from "express";
import { MonitoringProgramValidationError } from "../lib/monitoring/MonitoringProgram.js";
import * as service from "../lib/monitoring/programService.js";
import { CustomerCHH } from "../db/index.js";

/**
 * API REST de Monitoring Programs (EPIC-02 · STORY-03).
 * Controlador delgado: valida la forma de la petición, delega en el servicio y
 * traduce resultados/errores a HTTP. Las reglas de negocio viven en el servicio.
 *
 * Montado en /api/admin/programs.
 */
const router = Router();

// Errores de validación de dominio → 400 con la lista de problemas.
function handle(res, err) {
  if (err instanceof MonitoringProgramValidationError) {
    return res.status(400).json({ error: err.message, errors: err.errors });
  }
  return res.status(500).json({ error: "Internal error" });
}

// GET /api/admin/programs → lista todos los programas con conteo de clientes.
router.get("/", async (_req, res) => {
  const programs = service.listPrograms();
  const counts = await CustomerCHH.aggregate([
    { $group: { _id: "$customer_type", count: { $sum: 1 } } },
  ]);
  const byType = Object.fromEntries(counts.map((x) => [x._id, x.count]));
  const enriched = programs.map((p) => ({
    ...p,
    customerCount: byType[p.selectionCriteria?.customer_type] ?? 0,
  }));
  res.json(enriched);
});

// GET /api/admin/programs/:id → un programa, o 404.
router.get("/:id", (req, res) => {
  const program = service.getProgram(req.params.id);
  if (!program) return res.status(404).json({ error: "Program not found" });
  res.json(program);
});

// POST /api/admin/programs → crea un programa.
router.post("/", (req, res) => {
  try {
    res.status(201).json(service.createProgram(req.body ?? {}));
  } catch (err) {
    handle(res, err);
  }
});

// PUT /api/admin/programs/:id → actualiza un programa.
router.put("/:id", (req, res) => {
  try {
    const updated = service.updateProgram(req.params.id, req.body ?? {});
    if (!updated) return res.status(404).json({ error: "Program not found" });
    res.json(updated);
  } catch (err) {
    handle(res, err);
  }
});

// DELETE /api/admin/programs/:id → elimina un programa.
router.delete("/:id", (req, res) => {
  const existed = service.deleteProgram(req.params.id);
  if (!existed) return res.status(404).json({ error: "Program not found" });
  res.status(204).end();
});

export default router;
