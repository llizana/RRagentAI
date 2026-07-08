/**
 * EventEngine — CRUD de bolsas de eventos. Sin LLM, sin lógica de negocio.
 *
 * Responsabilidades:
 *   receive()   → inserta evento en pending (bolsa nueva)
 *   process()   → toma pending, aplica al CHH, mueve a processed
 *   hasPending()→ ¿hay eventos nuevos para un cliente?
 *
 * El LLM nunca llama a este engine. El scheduler lo invoca después de process()
 * para decidir si lanzar el análisis IA.
 */

import { randomUUID }            from "crypto";
import { CustomerEvent }         from "../../db/index.js";
import { applyEventToChh }       from "./eventAppliers.js";
import { getHistory, addCustomer } from "../dataStore.js";

// ── Helpers ───────────────────────────────────────────────────────────────────

function buildEventId() {
  return `EVT-${Date.now()}-${randomUUID().slice(0, 8)}`;
}

const EVENT_META = {
  "billing.invoice_issued":    { domain: "Billing",      title: "Factura emitida",      severity: "info",     impact: "neutral"  },
  "billing.invoice_paid":      { domain: "Billing",      title: "Factura pagada",        severity: "info",     impact: "positive" },
  "billing.invoice_overdue":   { domain: "Billing",      title: "Factura vencida",       severity: "warning",  impact: "negative" },
  "billing.dispute_opened":    { domain: "Billing",      title: "Disputa abierta",       severity: "warning",  impact: "negative" },
  "billing.dispute_resolved":  { domain: "Billing",      title: "Disputa resuelta",      severity: "info",     impact: "positive" },
  "support.ticket_opened":     { domain: "Support",      title: "Ticket de soporte",     severity: "warning",  impact: "negative" },
  "support.ticket_closed":     { domain: "Support",      title: "Ticket cerrado",        severity: "info",     impact: "positive" },
  "support.ticket_escalated":  { domain: "Support",      title: "Ticket escalado",       severity: "critical", impact: "negative" },
  "support.csat_received":     { domain: "Support",      title: "CSAT recibido",         severity: "info",     impact: "neutral"  },
  "consumption.meter_reading": { domain: "Consumption",  title: "Lectura de medidor",    severity: "info",     impact: "neutral"  },
  "provisioning.meter_fault":  { domain: "Provisioning", title: "Falla en medidor",      severity: "warning",  impact: "negative" },
  "provisioning.meter_repaired":{ domain: "Provisioning",title: "Medidor reparado",      severity: "info",     impact: "positive" },
};

function appendTimelineEntry(chh, evt) {
  const meta = EVENT_META[evt.type];
  if (!meta) return;
  if (!Array.isArray(chh.timeline)) chh.timeline = [];
  const entry = {
    event_id:   evt.event_id ?? buildEventId(),
    timestamp:  evt.timestamp,
    type:       evt.type,
    title:      meta.title,
    domain:     meta.domain,
    severity:   meta.severity,
    impact:     meta.impact,
    source:     evt.source ?? "system",
    actor:      "system",
    status:     "completed",
    related_to: [],
    tags:       [],
  };
  chh.timeline.push(entry);
}

// ── Engine ────────────────────────────────────────────────────────────────────

/**
 * Recibe un evento de un sistema externo y lo pone en la bolsa pending.
 * @returns {object} documento insertado
 */
export async function receive({ customer_id, event_id_override, type, source, origin = "external", beat_id, source_id, program_type, timestamp, metrics = {}, status = "pending" }) {
  const now = new Date();
  return CustomerEvent.create({
    customer_id,
    event_id:     event_id_override ?? buildEventId(),
    type,
    source,
    origin,
    ...(beat_id      ? { beat_id }      : {}),  // solo en bubu.program_run
    ...(source_id    ? { source_id }    : {}),  // solo en external: referencia al beat origen
    ...(program_type ? { program_type } : {}),
    timestamp:    new Date(timestamp ?? now),
    metrics,
    status,
    ...(status === "processed" ? { processed_at: now } : {}),
  });
}

/**
 * ¿Tiene eventos pendientes este cliente?
 */
export async function hasPending(customer_id) {
  const count = await CustomerEvent.countDocuments({ customer_id, status: "pending" });
  return count > 0;
}

/**
 * Retorna los eventos pending de un cliente (para enviarlo al LLM sin procesar).
 */
export async function getPending(customer_id) {
  return CustomerEvent.find({ customer_id, status: "pending" }).sort({ timestamp: 1 });
}

/**
 * Procesa todos los eventos pending de un cliente:
 *   1. Lock atómico pending → processing
 *   2. Aplica cada evento al CHH (JSON en disco)
 *   3. Persiste el CHH modificado
 *   4. Commit processing → processed
 *
 * Si algo falla, los eventos quedan en "failed" para retry.
 *
 * @returns {{ applied: number, skipped: number, events: object[] }}
 */
export async function process(customer_id) {
  // 1. Lock atómico: nadie más puede tomar estos eventos
  const now = new Date();
  await CustomerEvent.updateMany(
    { customer_id, status: "pending" },
    { $set: { status: "processing", processing_at: now } }
  );

  const events = await CustomerEvent.find(
    { customer_id, status: "processing" },
    null,
    { sort: { timestamp: 1 } }
  );

  if (!events.length) return { applied: 0, skipped: 0, events: [] };

  // 2. Leer CHH actual del disco
  const chh = getHistory(customer_id);
  if (!chh) {
    await _failAll(customer_id, "CHH not found");
    return { applied: 0, skipped: events.length, events: [] };
  }

  // 3. Aplicar cada evento al CHH
  let applied = 0;
  let skipped = 0;

  try {
    for (const evt of events) {
      const payload = {
        type:      evt.type,
        source:    evt.source,
        timestamp: evt.timestamp.toISOString(),
        metrics:   evt.metrics ?? {},
      };
      const changed = applyEventToChh(chh, payload);
      if (changed) {
        applied++;
        appendTimelineEntry(chh, { ...payload, event_id: evt.event_id });
      } else {
        skipped++;
      }
    }

    // 4. Persistir CHH modificado
    if (applied > 0) {
      addCustomer(customer_id, chh, null);
    }

    // 5. Commit: processing → processed
    await CustomerEvent.updateMany(
      { customer_id, status: "processing" },
      { $set: { status: "processed", processed_at: new Date() } }
    );

  } catch (err) {
    await _failAll(customer_id, err?.message ?? String(err));
    throw err;
  }

  return { applied, skipped, events };
}

/**
 * Retorna los últimos N eventos procesados de un cliente (historial).
 */
export async function getProcessed(customer_id, limit = 20) {
  return CustomerEvent.find(
    { customer_id, status: "processed" },
    null,
    { sort: { processed_at: -1 }, limit }
  );
}

// ── Internos ──────────────────────────────────────────────────────────────────

async function _failAll(customer_id, reason) {
  await CustomerEvent.updateMany(
    { customer_id, status: "processing" },
    {
      $set: { status: "failed", failed_at: new Date(), failure_reason: reason },
      $inc: { retry_count: 1 },
    }
  );
}
