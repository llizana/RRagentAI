import { Router } from "express";
import { fireMockEvent, getRecentEvents, isMock2Running, startMock2, stopMock2 } from "../lib/mockEvents.js";

const router = Router();

/**
 * POST /api/admin/mock-events/fire
 * Dispara un evento externo mock sobre un cliente real.
 * Body (opcional): { type: "recovery" | "disruption" }
 */
router.post("/mock-events/fire", async (req, res) => {
  const { type } = req.body ?? {};
  const evt = await fireMockEvent({ forceType: type });
  if (!evt) {
    return res.status(404).json({ error: "No hay clientes con issues aplicables para ese tipo de evento." });
  }
  res.json({ event: evt });
});

/**
 * GET /api/admin/mock-events/recent?limit=20
 * Devuelve los últimos N eventos disparados en esta sesión.
 */
router.get("/mock-events/recent", (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  res.json({ events: getRecentEvents(limit) });
});

/** GET /api/admin/mock-events/status → estado del generador periódico Mock-2. */
router.get("/mock-events/status", (_req, res) => {
  res.json({ running: isMock2Running() });
});

/** POST /api/admin/mock-events/toggle → activa/desactiva el generador periódico Mock-2. */
router.post("/mock-events/toggle", (_req, res) => {
  const running = isMock2Running();
  if (running) stopMock2(); else startMock2();
  res.json({ running: !running });
});

export default router;
