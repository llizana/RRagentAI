import { Router } from "express";
import { listCustomers, getHistory, getContract, getFindings, hasCustomer, addCustomer, saveFindings, getAssignment, setAssignment, clearAssignment } from "../lib/dataStore.js";
import { removeAssignment as removeQueueAssignment } from "../lib/workqueue/assignmentService.js";
import { assess } from "../lib/analysis.js";
import { generateMockHistory } from "../lib/mockCustomer.js";
import { analyzeCustomer } from "../lib/agent.js";
import { evaluateIntelligence } from "../lib/health/healthIntelligenceService.js";
import { receive } from "../lib/events/EventEngine.js";
import { registerActivity, ActivityCategory, ActivityStatus } from "../lib/activity/activityService.js";

const router = Router();

// generateMockHistory solo fija customer_profile.account_tier (Tier-1/2/3), no
// el customer_type (vip/enterprise/smb) que agrega /pipeline-stats — sin esto,
// los clientes creados por BUBU user quedan fuera del conteo de "Construir CHH".
const TIER_TO_TYPE = { "Tier-1": "vip", "Tier-2": "enterprise", "Tier-3": "smb" };

// Crea un cliente a demanda via SSE: emite eventos por cada paso del pipeline
// (datos crudos → CHH → IA) para que el frontend muestre progreso en tiempo real.
// Errores fatales (datos/CHH) cierran el stream con evento "error" + causa.
// Error de IA es no-fatal: los findings heurísticos ya quedaron persistidos.
router.post("/mock", async (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  if (!name) return res.status(400).json({ error: "El campo 'name' es obligatorio." });

  const owner = String(req.body?.owner ?? "").trim();
  const lang  = req.body?.lang === "en" ? "en" : "es";

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const emit = (event, data = {}) => res.write(`data: ${JSON.stringify({ event, ...data })}\n\n`);

  // Paso 1 — Datos crudos: history + contract
  emit("step", { step: "raw_data", status: "working" });
  let id;
  try {
    const mock = generateMockHistory(name);
    id = mock.id;
    mock.history.customer_type = TIER_TO_TYPE[mock.history.customer_profile?.account_tier] ?? "smb";
    if (!hasCustomer(id)) addCustomer(id, mock.history, mock.contract);
    if (owner && !getAssignment(id)) setAssignment(id, owner);
    // Entra al pipeline (nodo ESCUCHAR): la creación se origina en BUBU user,
    // no en un sistema externo ni en el scheduler. Va directo a "processed"
    // porque el CHH ya se construyó arriba, sin pasar por la bolsa pending.
    await receive({
      customer_id: id,
      type:        "customer.created",
      source:      "BUBU_USER",
      origin:      "user",
      status:      "processed",
      metrics:     { name, owner: owner || null },
    }).catch(() => {});
    registerActivity({
      category:     ActivityCategory.CUSTOMER_HEALTH,
      event:        "Customer created",
      description:  `Cliente creado vía BUBU user: ${mock.history.customer_name ?? name}`,
      customerId:   id,
      customerName: mock.history.customer_name ?? name,
      status:       ActivityStatus.SUCCESS,
      source:       "BUBU_USER",
    });
    emit("step", { step: "raw_data", status: "done" });
  } catch (err) {
    emit("error", { step: "raw_data", cause: err.message });
    return res.end();
  }

  // Paso 2 — CHH: evaluación de salud + findings heurísticos + cola
  emit("step", { step: "health", status: "working" });
  try {
    evaluateIntelligence(id, "manual");
    emit("step", { step: "health", status: "done" });
  } catch (err) {
    emit("error", { step: "health", cause: err.message });
    return res.end();
  }

  // Paso 3 — Análisis IA (no-fatal: si falla, los findings heurísticos quedan)
  emit("step", { step: "ai", status: "working" });
  let aiComplete = false;
  try {
    await analyzeCustomer(id, lang);
    aiComplete = true;
    emit("step", { step: "ai", status: "done" });
  } catch (err) {
    emit("step", { step: "ai", status: "error", cause: err.message });
  }

  // Completado — envía el resumen del cliente
  const h = getHistory(id);
  const a = assess(h);
  emit("complete", {
    id,
    aiComplete,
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
  res.end();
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
// También limpia la asignación operativa de la Work Queue (queue-assignments.json):
// si no se hace, queda un "ejecutivo asignado" huérfano cuando el cliente fue
// tomado desde la cola y luego soltado desde el portafolio (admin o BUBU user).
router.post("/:id/release", (req, res) => {
  clearAssignment(req.params.id);
  removeQueueAssignment(req.params.id);
  res.json({ ok: true, id: req.params.id, assigned_to: null });
});

// Full health history for one customer.
router.get("/:id", (req, res) => {
  const history = getHistory(req.params.id);
  if (!history) {
    console.warn(`[404] GET /api/customers/${req.params.id} — no encontrado`);
    return res.status(404).json({ error: "Cliente no encontrado." });
  }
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
