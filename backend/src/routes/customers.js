import { Router } from "express";
import { listCustomers, getHistory, getContract, getFindings, hasCustomer, addCustomer, saveFindings, getAssignment, setAssignment, clearAssignment } from "../lib/dataStore.js";
import { assess, buildHeuristicFindings } from "../lib/analysis.js";
import { generateMockHistory } from "../lib/mockCustomer.js";
import { analyzeCustomer } from "../lib/agent.js";

const router = Router();

// Genera un cliente "mock" (cuando preguntan por uno fuera del portafolio):
// fabrica su health history + contrato, lo persiste y dispara sus findings en
// segundo plano. Devuelve el resumen para que aparezca en el dashboard.
router.post("/mock", (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  if (!name) return res.status(400).json({ error: "El campo 'name' es obligatorio." });

  const owner = String(req.body?.owner ?? "").trim();
  const lang = req.body?.lang === "en" ? "en" : "es";
  const { id, history, contract } = generateMockHistory(name);
  let created = false;
  if (!hasCustomer(id)) {
    addCustomer(id, history, contract);
    created = true;
    // Análisis base (heurístico) al instante → el detalle ya muestra algo.
    saveFindings(id, buildHeuristicFindings(history));
    // El agente IA lo mejora en segundo plano (no bloquea la respuesta), en el idioma pedido.
    analyzeCustomer(id, lang).catch((e) => console.error(`Findings mock ${id}:`, e.message));
  }
  // Auto-asigna al usuario que lo pidió, solo si está libre (no roba a otro).
  if (owner && !getAssignment(id)) setAssignment(id, owner);

  const h = getHistory(id);
  const a = assess(h);
  res.status(created ? 201 : 200).json({
    id,
    created,
    customer: {
      id,
      customer_id: h.customer_id,
      customer_name: h.customer_name,
      segment: h.customer_profile?.segment,
      account_tier: h.customer_profile?.account_tier,
      days_to_renewal: h.domain_health?.provisioning?.days_to_renewal,
      annual_value: h.current_contract?.annual_value,
      status: a.status,
      priority: a.priority,
      assigned_to: getAssignment(id),
    },
  });
});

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
      assigned_to: getAssignment(id),
    };
  });
  res.json({ customers });
});

// Tomar un cliente: asignarlo al portafolio del usuario (si está libre).
router.post("/:id/claim", (req, res) => {
  if (!hasCustomer(req.params.id)) return res.status(404).json({ error: "Cliente no encontrado." });
  const owner = String(req.body?.owner ?? "").trim();
  if (!owner) return res.status(400).json({ error: "Falta 'owner'." });
  const current = getAssignment(req.params.id);
  if (current && current !== owner) {
    return res.status(409).json({ error: `Ya está tomado por ${current}.`, assigned_to: current });
  }
  setAssignment(req.params.id, owner);
  res.json({ ok: true, id: req.params.id, assigned_to: owner });
});

// Soltar un cliente: lo libera del portafolio (NO borra su historial).
router.post("/:id/release", (req, res) => {
  clearAssignment(req.params.id);
  res.json({ ok: true, id: req.params.id, assigned_to: null });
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
