/**
 * Mock Event Generator — simula sistemas externos (SAP, Zendesk, AMI, Field Ops).
 *
 * Responsabilidad ÚNICA: generar payloads realistas y enviarlos al EventEngine.
 * No toca el CHH. No escribe el timeline. No llama a evaluate ni refresh.
 * Exactamente lo que hará SAP en producción: POST /api/events y nada más.
 *
 * El pipeline interno (EventEngine → Scheduler → LLM) maneja el resto.
 */

import { randomUUID }      from "crypto";
import { listCustomers, getHistory, addCustomer } from "./dataStore.js";
import { receive }         from "./events/EventEngine.js";
import { registerActivity, ActivityCategory, ActivityStatus } from "./activity/activityService.js";
import { generateMockHistory, generateMockContract } from "./mockCustomer.js";

const MAX_RECENT = 50;
const recentEvents = [];

// Toggle: cuando false el mock no genera respuestas (simula sistema externo sin responder)
let mockEnabled = false;

export const isMockEnabled  = () => mockEnabled;
export const enableMock     = () => { mockEnabled = true;  return mockEnabled; };
export const disableMock    = () => { mockEnabled = false; return mockEnabled; };
export const toggleMock     = () => { mockEnabled = !mockEnabled; return mockEnabled; };

export function getRecentEvents(limit = 20) {
  return recentEvents.slice(0, limit);
}

// ── Generador periódico (Mock-2) ──────────────────────────────────────────────
// Estado en el servidor (no en el navegador): sobrevive a recargas de página y
// no puede quedar huérfano por desmontaje de un componente React.
const MOCK2_INTERVAL_MS = 15_000;
let mock2Timer = null;

export const isMock2Running = () => mock2Timer !== null;

export function startMock2() {
  if (mock2Timer) return false;
  fireMockEvent().catch(() => {});
  mock2Timer = setInterval(() => { fireMockEvent().catch(() => {}); }, MOCK2_INTERVAL_MS);
  if (typeof mock2Timer.unref === "function") mock2Timer.unref();
  return true;
}

export function stopMock2() {
  if (!mock2Timer) return false;
  clearInterval(mock2Timer);
  mock2Timer = null;
  return true;
}

function pushRecent(evt) {
  recentEvents.unshift(evt);
  if (recentEvents.length > MAX_RECENT) recentEvents.pop();
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function iso()     { return new Date().toISOString(); }
function dateStr() { return iso().slice(0, 10); }
function newId(prefix) { return `${prefix}-MOCK-${Date.now()}`; }

// ── Mock CHH generator ────────────────────────────────────────────────────────

const COMPANY_PREFIXES = ["Grupo","Servicios","Industrias","Comercial","Distribuidora","Energía","Soluciones","Inversiones"];
const COMPANY_NOUNS    = ["Andina","Central","Nacional","Global","Pacífico","Norte","Sur","Delta","Omega","Alpha"];
const COMPANY_SUFFIXES = ["S.A.","S.A.S.","Ltda.","Corp.","S.R.L."];
const TYPE_TIERS       = { vip: "Tier-1", enterprise: "Tier-2", smb: "Tier-3" };

let mockSeq = 1;

function generateMockCHH(customer_type) {
  const name   = `${pick(COMPANY_PREFIXES)} ${pick(COMPANY_NOUNS)} ${pick(COMPANY_SUFFIXES)}`;
  const asOf   = new Date().toISOString().slice(0, 10);
  const result = generateMockHistory(name, asOf);

  // Sobreescribir customer_id con formato ACC-MOCK y asignar customer_type
  const id = `ACC-MOCK-${Date.now()}-${String(mockSeq++).padStart(3, "0")}`;
  const chh = {
    ...result.history,
    customer_id:   id,
    customer_type,
    customer_profile: {
      ...result.history.customer_profile,
      account_tier: TYPE_TIERS[customer_type] ?? result.history.customer_profile?.account_tier,
    },
  };

  const contractMd = result.contract
    ? generateMockContract(name, result.history)
    : null;

  addCustomer(id, chh, contractMd);
  return chh;
}

// ── RECOVERY generators — resuelven problemas existentes en el CHH ────────────

function buildInvoicePaid(chh) {
  const invoices = (chh.domain_health?.billing?.invoices ?? [])
    .filter(i => i.status === "open" || i.status === "overdue" || i.status === "disputed");
  if (!invoices.length) return null;

  const invoice = pick(invoices);
  return {
    type:    "billing.invoice_paid",
    source:  "SAP_BILLING",
    metrics: {
      invoice_id: invoice.invoice_id,
      amount:     invoice.amount,
      paid_date:  dateStr(),
    },
    _summary: { domain: "Billing", description: `Factura ${invoice.invoice_id} pagada`, impact: "recovery" },
  };
}

function buildDisputeResolved(chh) {
  const disputes = (chh.domain_health?.billing?.disputes ?? [])
    .filter(d => d.status === "open");
  if (!disputes.length) return null;

  const dispute = pick(disputes);
  return {
    type:    "billing.dispute_resolved",
    source:  "CLIENT_PORTAL",
    metrics: {
      dispute_id:    dispute.dispute_id,
      resolved_date: dateStr(),
      resolution:    "Crédito aplicado y aceptado por el cliente",
    },
    _summary: { domain: "Billing", description: `Disputa ${dispute.dispute_id} resuelta`, impact: "recovery" },
  };
}

function buildTicketClosed(chh) {
  const tickets = (chh.domain_health?.support?.tickets ?? [])
    .filter(t => t.status === "open" && (t.severity === "critical" || t.severity === "high"));
  if (!tickets.length) return null;

  const ticket = pick(tickets);
  const slaHours = ticket.sla_target_hours ?? 24;
  return {
    type:    "support.ticket_closed",
    source:  "ZENDESK",
    metrics: {
      ticket_id:        ticket.ticket_id,
      resolved_date:    dateStr(),
      sla_actual_hours: Math.round(slaHours * 0.8),
      sla_breached:     false,
    },
    _summary: { domain: "Support", description: `Ticket crítico ${ticket.ticket_id} cerrado`, impact: "recovery" },
  };
}

function buildMeterReading(chh) {
  const cons  = chh.domain_health?.consumption;
  if (!cons?.readings?.length) return null;

  const baseline = cons.baseline_monthly ?? 100;
  const consumed = Math.round(baseline * (0.92 + Math.random() * 0.12));
  const now      = new Date();
  const period   = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  if ((cons.readings ?? []).find(r => r.period === period)) return null;

  const lastReading = cons.readings[cons.readings.length - 1];
  return {
    type:    "consumption.meter_reading",
    source:  "AMI_SYSTEM",
    metrics: {
      reading_id:     `RD-MOCK-${period}`,
      meter_id:       lastReading.meter_id ?? "MTR-MOCK",
      period,
      start_date:     `${period}-01`,
      end_date:       dateStr(),
      previous_index: lastReading.current_index ?? 0,
      current_index:  (lastReading.current_index ?? 0) + consumed,
      consumed,
      expected:       baseline,
      read_status:    "actual",
      observations:   [],
    },
    _summary: { domain: "Consumption", description: `Lectura normalizada — ${consumed} MWh`, impact: "recovery" },
  };
}

// ── DISRUPTION generators — generan nuevos problemas ─────────────────────────

function buildDisputeOpened(chh) {
  const invoices = (chh.domain_health?.billing?.invoices ?? [])
    .filter(i => i.status === "open" || i.status === "paid");
  const amount = Math.round(3000 + Math.random() * 12000);
  const reason = pick(["Facturación incorrecta", "Cargo no reconocido", "Doble cobro detectado", "Error en tarifa aplicada"]);
  return {
    type:    "billing.dispute_opened",
    source:  "CLIENT_PORTAL",
    metrics: {
      dispute_id:          newId("DISP"),
      invoice_id:          invoices.length ? pick(invoices).invoice_id : null,
      amount,
      reason,
      opened_date:         dateStr(),
      resolution_deadline: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    },
    _summary: { domain: "Billing", description: `Nueva disputa — "${reason}" por $${amount.toLocaleString()}`, impact: "disruption" },
  };
}

function buildCriticalTicket(_chh) {
  const subject  = pick(["Falla total de suministro", "Medidor sin lectura", "Corte no programado", "Alerta de seguridad en punto de servicio"]);
  const slaHours = 4;
  return {
    type:    "support.ticket_opened",
    source:  "FIELD_OPS",
    metrics: {
      ticket_id:        newId("TK"),
      subject,
      severity:         "critical",
      category:         "outage",
      channel:          "field",
      opened_date:      dateStr(),
      sla_target_hours: slaHours,
    },
    _summary: { domain: "Support", description: `Ticket crítico — "${subject}"`, impact: "disruption" },
  };
}

function buildMeterFault(chh) {
  const meters = (chh.domain_health?.provisioning?.service_points ?? [])
    .flatMap(sp => sp.meters ?? [])
    .filter(m => m.status === "ok");
  if (!meters.length) return null;

  const meter = pick(meters);
  return {
    type:    "provisioning.meter_fault",
    source:  "FIELD_OPS",
    metrics: {
      meter_id:   meter.meter_id,
      fault_date: dateStr(),
      fault_type: pick(["communication_loss", "physical_damage", "calibration_error"]),
    },
    _summary: { domain: "Provisioning", description: `Falla en medidor ${meter.meter_id}`, impact: "disruption" },
  };
}

// ── Motor principal ───────────────────────────────────────────────────────────

const RECOVERY_BUILDERS    = [buildInvoicePaid, buildDisputeResolved, buildTicketClosed, buildMeterReading];
const DISRUPTION_BUILDERS  = [buildDisputeOpened, buildCriticalTicket, buildMeterFault];

/**
 * Genera y envía un mock event para un cliente específico.
 * Usado por el scheduler para simular la respuesta de sistemas externos.
 */
export async function fireMockEventForCustomer(customerId, { forceType, source_id, program_type } = {}) {
  const chh = getHistory(customerId);
  if (!chh) return null;

  const isRecovery = forceType ? forceType === "recovery" : Math.random() < 0.70;
  const builders   = isRecovery ? RECOVERY_BUILDERS : DISRUPTION_BUILDERS;
  const shuffled   = [...builders].sort(() => Math.random() - 0.5);

  for (const build of shuffled) {
    const payload = build(chh);
    if (!payload) continue;

    const { _summary, ...eventData } = payload;

    await receive({
      customer_id:  customerId,
      type:         eventData.type,
      source:       eventData.source,
      origin:       "external",
      source_id,      // referencia al beat que originó este request
      program_type,
      timestamp:    iso(),
      metrics:      eventData.metrics,
    });

    const result = {
      id:           randomUUID(),
      timestamp:    iso(),
      customerId,
      customerName: chh.customer_name ?? customerId,
      domain:       _summary.domain,
      source:       eventData.source,
      description:  _summary.description,
      impact:       _summary.impact,
      type:         isRecovery ? "recovery" : "disruption",
      eventType:    eventData.type,
    };

    registerActivity({
      category:     ActivityCategory.CUSTOMER_HEALTH,
      event:        isRecovery ? "External Event: Recovery" : "External Event: Disruption",
      description:  `[${eventData.source}] ${_summary.description}`,
      customerId,
      customerName: result.customerName,
      status:       isRecovery ? ActivityStatus.SUCCESS : ActivityStatus.INFO,
      source:       eventData.source,
    });

    pushRecent(result);
    return result;
  }

  return null;
}

/**
 * Simula la respuesta del sistema externo al beat de request.
 * Envía UN evento bubu.customer_list.response con todos los programas,
 * y por cada cliente descubierto crea un pending bubu.customer_discovered
 * para que el engine lo procese normalmente.
 */
export async function fireMockCustomerListResponse(requestEventId, requests) {
  const programs = [];
  const discovered = [];

  const FAIL_REASONS = [
    { code: "CUSTOMERS_NOT_FOUND",  message: "No se encontraron clientes para el criterio." },
    { code: "TIMEOUT",              message: "El sistema externo no respondió a tiempo." },
    { code: "RATE_LIMIT_EXCEEDED",  message: "Límite de consultas alcanzado. Reintente en 60s." },
    { code: "DATA_UNAVAILABLE",     message: "Datos no disponibles en este momento." },
  ];

  for (const req of requests) {
    const program_type = req.program.selectionCriteria?.customer_type?.toUpperCase() ?? req.program.name;
    const ctype = req.program.selectionCriteria?.customer_type ?? "smb";

    // 25% de probabilidad de fallo por programa
    if (Math.random() < 0.25) {
      programs.push({ program: program_type, status: "FAILED", error: pick(FAIL_REASONS) });
      continue;
    }

    try {
      const newChh = generateMockCHH(ctype);
      programs.push({
        program:      program_type,
        status:       "SUCCESS",
        record_count: 1,
        customer_id:  newChh.customer_id,
        payload: { storage: "mongodb", collection: "customers_chh", customer_id: newChh.customer_id },
      });
      discovered.push({ customerId: newChh.customer_id, program_type });
    } catch {
      programs.push({ program: program_type, status: "FAILED", error: { code: "CHH_GENERATION_FAILED", message: "Error interno al generar CHH." } });
    }
  }

  const ok = programs.filter(p => p.status === "SUCCESS").length;
  const overallStatus = ok === programs.length ? "SUCCESS" : ok === 0 ? "FAILED" : "PARTIAL_SUCCESS";

  const responseEvent = await receive({
    customer_id: "SYSTEM",
    type:        "bubu.customer_list.response",
    source:      "EXTERNAL_SYSTEM",
    origin:      "external",
    source_id:   requestEventId,
    status:      "processed",
    metrics:     { status: overallStatus, programs },
  });

  return { status: overallStatus, programs, discovered, responseEventId: responseEvent.event_id };
}

export async function fireMockEvent({ forceType } = {}) {
  const ids = listCustomers();
  if (!ids.length) return null;

  const shuffled = [...ids].sort(() => Math.random() - 0.5);
  for (const customerId of shuffled) {
    const result = await fireMockEventForCustomer(customerId, { forceType });
    if (result) return result;
  }

  return null;
}
