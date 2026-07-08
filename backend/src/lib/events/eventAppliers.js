/**
 * Event Appliers — cada función recibe el CHH (objeto JSON) y el evento,
 * muta la sección correcta del domain_health y retorna true si hubo cambio.
 *
 * El LLM nunca toca este archivo. Solo el EventEngine lo llama.
 */

// ── Billing ───────────────────────────────────────────────────────────────────

function applyInvoiceIssued(chh, { metrics }) {
  const billing = chh.domain_health?.billing;
  if (!billing) return false;
  if (!billing.invoices) billing.invoices = [];
  if (billing.invoices.find(i => i.invoice_id === metrics.invoice_id)) return false;
  billing.invoices.push({
    invoice_id:   metrics.invoice_id,
    issue_date:   metrics.issue_date ?? new Date().toISOString().slice(0, 10),
    due_date:     metrics.due_date,
    amount:       metrics.amount,
    status:       "open",
    reading_refs: metrics.reading_refs ?? [],
  });
  return true;
}

function applyInvoicePaid(chh, { metrics }) {
  const invoice = chh.domain_health?.billing?.invoices?.find(i => i.invoice_id === metrics.invoice_id);
  if (!invoice) return false;
  invoice.status    = "paid";
  invoice.paid_date = metrics.paid_date ?? new Date().toISOString().slice(0, 10);
  if (invoice.days_overdue) invoice.days_overdue = 0;
  return true;
}

function applyInvoiceOverdue(chh, { metrics }) {
  const invoice = chh.domain_health?.billing?.invoices?.find(i => i.invoice_id === metrics.invoice_id);
  if (!invoice) return false;
  invoice.status     = "overdue";
  invoice.days_overdue = metrics.days_overdue ?? 1;
  return true;
}

function applyDisputeOpened(chh, { metrics }) {
  const billing = chh.domain_health?.billing;
  if (!billing) return false;
  if (!billing.disputes) billing.disputes = [];
  if (billing.disputes.find(d => d.dispute_id === metrics.dispute_id)) return false;
  billing.disputes.push({
    dispute_id:          metrics.dispute_id,
    invoice_id:          metrics.invoice_id,
    opened_date:         metrics.opened_date ?? new Date().toISOString().slice(0, 10),
    resolution_deadline: metrics.resolution_deadline,
    amount:              metrics.amount,
    reason:              metrics.reason,
    charge_type:         metrics.charge_type,
    status:              "open",
  });
  // Si la factura existe, marcarla como en disputa
  const invoice = billing.invoices?.find(i => i.invoice_id === metrics.invoice_id);
  if (invoice) invoice.status = "disputed";
  return true;
}

function applyDisputeResolved(chh, { metrics }) {
  const dispute = chh.domain_health?.billing?.disputes?.find(d => d.dispute_id === metrics.dispute_id);
  if (!dispute) return false;
  dispute.status        = "resolved";
  dispute.resolved_date = metrics.resolved_date ?? new Date().toISOString().slice(0, 10);
  return true;
}

// ── Support ───────────────────────────────────────────────────────────────────

function applyTicketOpened(chh, { metrics }) {
  const support = chh.domain_health?.support;
  if (!support) return false;
  if (!support.tickets) support.tickets = [];
  if (support.tickets.find(t => t.ticket_id === metrics.ticket_id)) return false;
  support.tickets.push({
    ticket_id:        metrics.ticket_id,
    subject:          metrics.subject,
    category:         metrics.category ?? "general",
    channel:          metrics.channel ?? "portal",
    severity:         metrics.severity ?? "medium",
    status:           "open",
    opened_date:      metrics.opened_date ?? new Date().toISOString().slice(0, 10),
    sla_target_hours: metrics.sla_target_hours ?? 24,
    sla_actual_hours: null,
    sla_breached:     false,
    related_to:       metrics.related_to ?? [],
  });
  return true;
}

function applyTicketClosed(chh, { metrics }) {
  const ticket = chh.domain_health?.support?.tickets?.find(t => t.ticket_id === metrics.ticket_id);
  if (!ticket) return false;
  ticket.status           = "resolved";
  ticket.resolved_date    = metrics.resolved_date ?? new Date().toISOString().slice(0, 10);
  ticket.sla_actual_hours = metrics.sla_actual_hours;
  if (typeof metrics.sla_breached === "boolean") ticket.sla_breached = metrics.sla_breached;
  return true;
}

function applyTicketEscalated(chh, { metrics }) {
  const ticket = chh.domain_health?.support?.tickets?.find(t => t.ticket_id === metrics.ticket_id);
  if (!ticket) return false;
  ticket.status      = "escalated";
  ticket.sla_breached = true;
  return true;
}

function applyCsatReceived(chh, { metrics, timestamp }) {
  const support = chh.domain_health?.support;
  if (!support) return false;
  if (!support.csat_scores) support.csat_scores = [];
  support.csat_scores.push({
    date:      timestamp?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
    score:     metrics.score,
    survey_id: metrics.survey_id,
  });
  return true;
}

// ── Consumption ───────────────────────────────────────────────────────────────

function applyMeterReading(chh, { metrics }) {
  const cons = chh.domain_health?.consumption;
  if (!cons) return false;
  if (!cons.readings) cons.readings = [];
  if (cons.readings.find(r => r.reading_id === metrics.reading_id)) return false;
  cons.readings.push({
    reading_id:     metrics.reading_id,
    meter_id:       metrics.meter_id,
    period:         metrics.period,
    start_date:     metrics.start_date,
    end_date:       metrics.end_date,
    previous_index: metrics.previous_index,
    current_index:  metrics.current_index,
    consumed:       metrics.consumed,
    expected:       metrics.expected ?? cons.baseline_monthly,
    peak_demand_kw: metrics.peak_demand_kw,
    read_status:    metrics.read_status ?? "actual",
    observations:   metrics.observations ?? [],
  });
  // Actualizar rollup
  if (!cons.rollup_monthly) cons.rollup_monthly = [];
  const existing = cons.rollup_monthly.find(r => r.period === metrics.period);
  if (existing) {
    existing.consumed += metrics.consumed;
    existing.reliable  = existing.reliable && metrics.read_status === "actual";
  } else {
    cons.rollup_monthly.push({
      period:   metrics.period,
      consumed: metrics.consumed,
      reliable: metrics.read_status === "actual",
    });
  }
  return true;
}

// ── Provisioning ──────────────────────────────────────────────────────────────

function applyMeterFault(chh, { metrics }) {
  const prov = chh.domain_health?.provisioning;
  if (!prov) return false;
  for (const sp of prov.service_points ?? []) {
    const meter = sp.meters?.find(m => m.meter_id === metrics.meter_id);
    if (meter) {
      meter.status               = "fault";
      meter.fault_reported_date  = metrics.fault_date ?? new Date().toISOString().slice(0, 10);
      return true;
    }
  }
  return false;
}

function applyMeterRepaired(chh, { metrics }) {
  const prov = chh.domain_health?.provisioning;
  if (!prov) return false;
  for (const sp of prov.service_points ?? []) {
    const meter = sp.meters?.find(m => m.meter_id === metrics.meter_id);
    if (meter) {
      meter.status              = "ok";
      meter.fault_reported_date = null;
      return true;
    }
  }
  return false;
}

// ── Router principal ──────────────────────────────────────────────────────────

const APPLIERS = {
  "billing.invoice_issued":    applyInvoiceIssued,
  "billing.invoice_paid":      applyInvoicePaid,
  "billing.invoice_overdue":   applyInvoiceOverdue,
  "billing.dispute_opened":    applyDisputeOpened,
  "billing.dispute_resolved":  applyDisputeResolved,

  "support.ticket_opened":     applyTicketOpened,
  "support.ticket_closed":     applyTicketClosed,
  "support.ticket_escalated":  applyTicketEscalated,
  "support.csat_received":     applyCsatReceived,

  "consumption.meter_reading": applyMeterReading,

  "provisioning.meter_fault":    applyMeterFault,
  "provisioning.meter_repaired": applyMeterRepaired,
};

/**
 * Aplica un evento al CHH (objeto JSON mutable).
 * Actualiza domain_health._last_event en la sección correcta.
 * @returns {boolean} true si el CHH fue modificado
 */
export function applyEventToChh(chh, event) {
  const applier = APPLIERS[event.type];
  if (!applier) return false;

  const changed = applier(chh, event);
  if (!changed) return false;

  // Marcar cuándo fue el último evento en esta sección
  const domain = event.type.split(".")[0];
  if (chh.domain_health?.[domain]) {
    chh.domain_health[domain]._last_event = {
      type:      event.type,
      source:    event.source,
      timestamp: event.timestamp,
    };
  }

  return true;
}
