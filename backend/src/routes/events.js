/**
 * POST /api/events  — puerta de entrada de eventos de sistemas externos.
 * GET  /api/events/:customerId/pending
 * GET  /api/events/:customerId/processed
 */

import { Router }       from "express";
import { receive, hasPending, getPending, getProcessed, process as processEvents }
  from "../lib/events/EventEngine.js";
import { listCustomers } from "../lib/dataStore.js";

const router = Router();

// Recibir un evento de un sistema externo
router.post("/", async (req, res) => {
  const { customer_id, type, source, origin, timestamp, metrics } = req.body ?? {};

  if (!customer_id) return res.status(400).json({ error: "customer_id requerido" });
  if (!type)        return res.status(400).json({ error: "type requerido" });
  if (!source)      return res.status(400).json({ error: "source requerido" });

  const known = listCustomers();
  if (!known.includes(customer_id)) {
    return res.status(404).json({ error: `Cliente ${customer_id} no encontrado en BUBU` });
  }

  const event = await receive({ customer_id, type, source, origin: origin ?? "external", timestamp, metrics });
  res.status(201).json({ event_id: event.event_id, status: event.status });
});

// Procesar eventos pending de un cliente manualmente
router.post("/:customerId/process", async (req, res) => {
  const { customerId } = req.params;
  const result = await processEvents(customerId);
  res.json(result);
});

// Ver bolsa pending de un cliente
router.get("/:customerId/pending", async (req, res) => {
  const events = await getPending(req.params.customerId);
  res.json({ events, count: events.length });
});

// Ver historial procesado de un cliente
router.get("/:customerId/processed", async (req, res) => {
  const limit  = Math.min(Number(req.query.limit) || 20, 100);
  const events = await getProcessed(req.params.customerId, limit);
  res.json({ events, count: events.length });
});

export default router;
