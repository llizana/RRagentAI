import { Router } from "express";
import { listCustomers, getHistory, getContract, getFindings } from "../lib/dataStore.js";
import { assess } from "../lib/analysis.js";

const router = Router();

// Portfolio list with heuristic status + priority.
router.get("/", (_req, res) => {
  const customers = listCustomers().map((id) => {
    const history = getHistory(id);
    const { status, priority, signals } = assess(history);
    return {
      id,
      customer_id: history.customer_id,
      customer_name: history.customer_name,
      segment: history.customer_profile?.segment,
      account_tier: history.customer_profile?.account_tier,
      account_manager: history.customer_profile?.account_manager,
      days_to_renewal: history.domain_health?.provisioning?.days_to_renewal,
      annual_value: history.current_contract?.annual_value,
      status,
      priority,
      signals,
      analyzed: Boolean(getFindings(id)),
    };
  });
  res.json({ customers });
});

// Full health history for one customer.
router.get("/:id", (req, res) => {
  const history = getHistory(req.params.id);
  if (!history) return res.status(404).json({ error: "Cliente no encontrado." });
  const { status, priority, signals } = assess(history);
  res.json({
    id: req.params.id,
    history,
    contract: getContract(req.params.id),
    assessment: { status, priority, signals },
  });
});

// Latest persisted AI findings for one customer.
router.get("/:id/analysis", (req, res) => {
  const findings = getFindings(req.params.id);
  if (!findings) {
    return res.status(404).json({ error: "Sin análisis. Ejecuta la revisión del portafolio primero." });
  }
  res.json({ findings });
});

export default router;
