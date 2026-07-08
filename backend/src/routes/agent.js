import { Router } from "express";
import { listCustomers } from "../lib/dataStore.js";
import { analyzeCustomer } from "../lib/agent.js";
import { buildWatchlist } from "../lib/watchlist.js";

const router = Router();

// Run the portfolio review: analyze every customer and persist findings.
router.post("/run", async (_req, res) => {
  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({ error: "Falta OPENAI_API_KEY en el entorno del backend." });
  }

  const results = [];
  for (const id of listCustomers()) {
    try {
      const findings = await analyzeCustomer(id);
      results.push({ id, status: findings.status, priority: findings.priority, ok: true });
    } catch (err) {
      console.error(`Error analizando ${id}:`, err.message);
      results.push({ id, ok: false, error: err.message });
    }
  }

  res.json({ analyzed: results.filter((r) => r.ok).length, results, watchlist: buildWatchlist() });
});

// Analyze a single customer on demand.
router.post("/:customerId/analyze", async (req, res) => {
  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({ error: "Falta OPENAI_API_KEY en el entorno del backend." });
  }
  try {
    const findings = await analyzeCustomer(req.params.customerId);
    res.json({ ok: true, status: findings.status, priority: findings.priority });
  } catch (err) {
    console.error(`Error analizando ${req.params.customerId}:`, err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Current prioritized watchlist (heuristic + persisted findings).
router.get("/watchlist", (_req, res) => {
  res.json({ watchlist: buildWatchlist() });
});

export default router;
