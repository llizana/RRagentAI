import { Router } from "express";
import { CustomerCHH, CustomerFindings, CustomerEvent, CustomerHealthTimeline, CustomerHealthRecord } from "../db/index.js";
import { listCustomers, getHistory, getHealthRecord, reloadCustomer, getAssignment, removeCustomer } from "../lib/dataStore.js"; // listCustomers retorna string[] de IDs
import { evaluateIntelligence } from "../lib/health/healthIntelligenceService.js";
import { analyzeCustomer } from "../lib/agent.js";
import { getQueue } from "../lib/workqueue/queueService.js";

const router = Router();

/**
 * Detecta clientes cuyo estado en la UI puede estar desactualizado.
 *
 * Dos condiciones independientes:
 *   1. healthStale  — el health record EN MEMORIA es anterior a chh.updatedAt
 *                     → impacta el badge de salud en Work Queue y Dashboard
 *   2. findingsStale — findings.generated_at < chh.updatedAt
 *                     → impacta el texto del análisis LLM en la vista de cliente
 *
 * La primera es la más visible para el usuario porque es lo que muestra la UI
 * en los listados. La segunda es más profunda (requiere LLM).
 */
async function detectStale() {
  const ids = listCustomers();
  const stale = [];

  for (const id of ids) {
    const [chh, findings] = await Promise.all([
      CustomerCHH.findOne({ customer_id: id }, { updatedAt: 1, customer_name: 1 }).lean(),
      CustomerFindings.findOne({ customer_id: id }, { generated_at: 1, status: 1 }).lean(),
    ]);

    if (!chh) continue;

    const chhUpdated     = chh.updatedAt ? new Date(chh.updatedAt) : null;
    const findingsDate   = findings?.generated_at ? new Date(findings.generated_at) : null;

    // Health record en memoria del proceso backend (fuente real de la UI)
    const inMemRecord    = getHealthRecord(id);
    const evaluatedDate  = inMemRecord?.evaluatedAt ? new Date(inMemRecord.evaluatedAt) : null;

    const healthStale  = !evaluatedDate || (chhUpdated && chhUpdated > evaluatedDate);
    const findingsStale = !findings || (chhUpdated && findingsDate && chhUpdated > findingsDate);

    if (healthStale || findingsStale) {
      stale.push({
        customerId:    id,
        customerName:  chh.customer_name ?? id,
        chhUpdatedAt:  chh.updatedAt,
        lastEvaluated: inMemRecord?.evaluatedAt ?? null,
        lastAnalysis:  findings?.generated_at ?? null,
        currentStatus: inMemRecord?.status ?? findings?.status ?? null,
        healthStale,
        findingsStale,
      });
    }
  }

  return stale;
}

/**
 * GET /api/admin/pipeline-stats
 * Métricas de cada etapa del pipeline de inteligencia BUBU.
 */
router.get("/pipeline-stats", async (_req, res) => {
  try {
    const [eventTotal, eventPending, eventByOrigin, beatStats, chhByType, findingsTotal, findingsLLM, sanosCount, healthTotal] = await Promise.all([
      CustomerEvent.countDocuments({}),
      CustomerEvent.countDocuments({ status: "pending" }),
      CustomerEvent.aggregate([
        { $match: { status: "processed" } },
        { $group: { _id: "$origin", count: { $sum: 1 } } },
      ]),
      // Beats: cuántos latidos hubo y cuántos generaron al menos 1 respuesta externa
      CustomerEvent.aggregate([
        { $match: { origin: "bubu", type: "bubu.program_run", beat_id: { $exists: true } } },
        { $group: { _id: "$beat_id", programs: { $sum: 1 } } },
        { $group: { _id: null, total_beats: { $sum: 1 } } },
      ]),
      CustomerCHH.aggregate([
        { $group: { _id: "$customer_type", count: { $sum: 1 } } },
      ]),
      CustomerFindings.countDocuments(),
      CustomerFindings.countDocuments({ heuristic_only: false }),
      CustomerHealthRecord.countDocuments({ status: "Stable" }),
      CustomerHealthRecord.countDocuments(),
    ]);

    const byOrigin = Object.fromEntries(eventByOrigin.map((x) => [x._id ?? "external", x.count]));
    const beats    = beatStats[0]?.total_beats ?? 0;
    const byType   = Object.fromEntries(chhByType.map((x) => [x._id ?? "unknown", x.count]));
    const queue    = getQueue();
    const assigned = listCustomers().filter((id) => !!getAssignment(id)).length;
    const chhTotal = (byType.vip ?? 0) + (byType.enterprise ?? 0) + (byType.smb ?? 0);

    res.json({
      eventos:  {
        total:    eventTotal,
        pending:  eventPending,
        beats,
        bubu:     byOrigin.bubu     ?? 0,
        user:     byOrigin.user     ?? 0,
        external: byOrigin.external ?? 0,
      },
      clientes: {
        total:      chhTotal,
        vip:        byType.vip        ?? 0,
        enterprise: byType.enterprise ?? 0,
        smb:        byType.smb        ?? 0,
      },
      hallazgos:      { total: findingsTotal, llm: findingsLLM },
      healthDecisions:{ total: healthTotal },
      cola:           { total: queue.length },
      asignados:      { total: assigned },
      sanos:          { total: sanosCount },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * DELETE /api/admin/events — limpia todos los CustomerEvents (solo dev/admin).
 */
router.delete("/events", async (_req, res) => {
  try {
    const { deletedCount } = await CustomerEvent.deleteMany({});
    res.json({ deleted: deletedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/admin/events/recent?limit=20
 * Últimos N CustomerEvents para la vista "Actividad en vivo".
 * Incluye event_id (ID propio) y source_id (beat que lo originó, solo en external).
 */
router.get("/events/recent", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 50);
    const events = await CustomerEvent.find(
      {},
      { event_id: 1, customer_id: 1, type: 1, source: 1, origin: 1, beat_id: 1, source_id: 1, program_type: 1, timestamp: 1, status: 1, metrics: 1 }
    )
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    // Enriquecer con nombre de cliente
    const result = events.map((e) => {
      const chh = getHistory(e.customer_id);
      return {
        event_id:     e.event_id,
        source_id:    e.source_id ?? null,   // beat que originó (solo external)
        beat_id:      e.beat_id  ?? null,    // ID del latido (solo bubu.program_run)
        customer_id:  e.customer_id,
        customer_name: e.customer_id === "SYSTEM" ? null : (chh?.customer_name ?? e.customer_id),
        type:         e.type,
        source:       e.source,
        origin:       e.origin,
        program_type: e.program_type ?? null,
        metrics:      e.metrics ?? {},
        timestamp:    e.timestamp,
        status:       e.status,
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/admin/beats/recent?limit=8
 * Últimos N beats con sus respuestas externas agrupadas por beat_id.
 * Permite trazar: 1 latido → N CHH respondidos.
 */
router.get("/beats/recent", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 8, 20);

    // Últimos beats (agrupados por beat_id, ordenados por más reciente)
    const beatGroups = await CustomerEvent.aggregate([
      { $match: { type: "bubu.program_run", beat_id: { $exists: true } } },
      { $sort:  { timestamp: -1 } },
      { $group: { _id: "$beat_id", timestamp: { $first: "$timestamp" }, programs: { $addToSet: "$program_type" } } },
      { $sort:  { timestamp: -1 } },
      { $limit: limit },
    ]);

    if (!beatGroups.length) return res.json([]);

    const beatIds = beatGroups.map((b) => b._id);

    // Respuestas externas que comparten esos beat_ids
    const responses = await CustomerEvent.find(
      { origin: "external", beat_id: { $in: beatIds } },
      { customer_id: 1, program_type: 1, type: 1, source: 1, beat_id: 1, timestamp: 1 }
    ).lean();

    // Enriquecer con nombre de cliente
    const nameMap = {};
    for (const r of responses) {
      if (!nameMap[r.customer_id]) {
        const chh = getHistory(r.customer_id);
        nameMap[r.customer_id] = chh?.customer_name ?? r.customer_id;
      }
    }

    // Agrupar respuestas por beat_id
    const responsesByBeat = {};
    for (const r of responses) {
      (responsesByBeat[r.beat_id] ??= []).push({
        customer_id:   r.customer_id,
        customer_name: nameMap[r.customer_id],
        program_type:  r.program_type,
        type:          r.type,
        source:        r.source,
        timestamp:     r.timestamp,
      });
    }

    const result = beatGroups.map((b) => ({
      beat_id:   b._id,
      timestamp: b.timestamp,
      programs:  b.programs.sort(),
      responses: responsesByBeat[b._id] ?? [],
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/admin/analysis/stale
 * Lista clientes con análisis desactualizado.
 */
router.get("/analysis/stale", async (_req, res) => {
  try {
    const stale = await detectStale();
    res.json({ count: stale.length, customers: stale });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/admin/analysis/refresh-stale
 * Re-sincroniza la UI en dos fases:
 *   Fase 1 (sync, inmediata): evaluateIntelligence para todos los healthStale
 *          → actualiza el cache en memoria ANTES de responder al cliente
 *          → el Work Queue ya tiene datos frescos cuando el frontend re-carga
 *   Fase 2 (async, background): analyzeCustomer para los findingsStale
 *          → el texto del análisis LLM se actualiza en 10-30 s
 */
router.post("/analysis/refresh-stale", async (_req, res) => {
  try {
    const stale = await detectStale();
    if (!stale.length) return res.json({ refreshed: 0, customers: [] });

    // Fase 1 — sincrónica: re-hidrata cache desde MongoDB y re-evalúa
    for (const { customerId } of stale) {
      try {
        await reloadCustomer(customerId);       // cache ← MongoDB (CHH + findings frescos)
        evaluateIntelligence(customerId, "refresh"); // health record ← CHH actualizado
      } catch { /* continúa con el siguiente */ }
    }

    // Fase 2 — background: LLM solo donde findings también están obsoletos
    const needLlm = stale.filter((s) => s.findingsStale);
    if (needLlm.length) {
      (async () => {
        for (const { customerId } of needLlm) {
          try { await analyzeCustomer(customerId); } catch (err) {
            console.error(`[analysis] LLM refresh error ${customerId}:`, err.message);
          }
        }
      })();
    }

    res.json({
      refreshed:      stale.length,
      healthUpdated:  stale.filter((s) => s.healthStale).length,
      llmQueued:      needLlm.length,
      customers:      stale.map((s) => s.customerId),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/admin/analysis/refresh/:customerId
 * Re-análisis para un cliente específico (manual).
 */
router.post("/analysis/refresh/:customerId", async (req, res) => {
  const { customerId } = req.params;
  const chh = getHistory(customerId);
  if (!chh) return res.status(404).json({ error: "Cliente no encontrado" });

  evaluateIntelligence(customerId, "refresh");
  analyzeCustomer(customerId).catch((err) =>
    console.error(`[analysis] refresh error ${customerId}:`, err.message)
  );

  res.json({ status: "running", customerId });
});

/**
 * DELETE /api/admin/customers/mock
 * Elimina todos los clientes cuyo ID empieza con ACC-MOCK de memoria y MongoDB.
 */
router.delete("/customers/mock", async (_req, res) => {
  const ids = listCustomers().filter((id) => id.startsWith("ACC-MOCK"));
  if (!ids.length) return res.json({ deleted: 0, ids: [] });

  for (const id of ids) removeCustomer(id);

  // Limpiar también eventos, findings, health records y timelines de esos IDs
  await Promise.all([
    CustomerEvent.deleteMany({ customer_id: { $in: ids } }),
    CustomerFindings.deleteMany({ customer_id: { $in: ids } }),
    CustomerHealthRecord.deleteMany({ customerId: { $in: ids } }),
    CustomerHealthTimeline.deleteMany({ customerId: { $in: ids } }),
  ]);

  res.json({ deleted: ids.length, ids });
});

export default router;
