/**
 * Deterministic heuristic assessment of a customer's health history (schema 2.0).
 * No LLM calls — produces the status/priority/signals that feed the dashboard
 * and watchlist instantly and reliably.
 *
 * Key rule: consumption decline is computed only from RELIABLE readings.
 * Estimated / failed readings (broken meter, no access) are never counted as
 * real deterioration — they surface as a separate data-quality caveat.
 */

const STATUS = { STABLE: "Stable", WARNING: "Warning", CRITICAL: "Critical" };
const PRIORITY = { LOW: "Low", MEDIUM: "Medium", HIGH: "High" };

/** Percentage decline between the first and last reliable readings (positive = decline). */
function reliableDecline(rollup = []) {
  const pts = rollup.filter((r) => r.reliable && typeof r.consumed === "number");
  if (pts.length < 2) return 0;
  const first = pts[0].consumed;
  const last = pts[pts.length - 1].consumed;
  if (!first) return 0;
  return Math.round(((first - last) / first) * 100);
}

/**
 * @param {object} history customer health history (schema 2.0)
 * @returns {{ status: string, priority: string, score: number, decline: number,
 *   affectedDomains: number, signals: Array<{ domain, severity, message }> }}
 */
export function assess(history) {
  const dh = history?.domain_health ?? {};
  const signals = [];
  let score = 0;

  // --- Consumption (reliable readings only) ---
  const rollup = dh.consumption?.rollup_monthly ?? [];
  const decline = reliableDecline(rollup);
  if (decline >= 30) {
    signals.push({ domain: "Consumption", severity: "high", message: `Consumo confiable -${decline}% en el periodo` });
    score += 3;
  } else if (decline >= 15) {
    signals.push({ domain: "Consumption", severity: "medium", message: `Consumo confiable -${decline}% en el periodo` });
    score += 2;
  }
  const recentUnreliable = rollup.slice(-2).filter((r) => !r.reliable).length;
  if (recentUnreliable > 0) {
    // Data-quality caveat — does NOT add to the deterioration score.
    signals.push({
      domain: "Consumption",
      severity: "low",
      message: `${recentUnreliable} lectura(s) reciente(s) no confiable(s) (medidor dañado / sin acceso)`,
    });
  }

  // --- Billing (derived from invoices + open disputes) ---
  const billing = dh.billing ?? {};
  const invoices = billing.invoices ?? [];
  const maxOverdue = invoices.reduce((m, i) => Math.max(m, i.days_overdue ?? 0), 0);
  const openDisputes = (billing.disputes ?? []).filter((d) => (d.status ?? "open") !== "resolved").length;
  if (maxOverdue > 30 || openDisputes > 0) {
    const sev = maxOverdue > 40 ? "high" : "medium";
    const parts = [];
    if (openDisputes) parts.push(`${openDisputes} disputa(s) abierta(s)`);
    if (maxOverdue) parts.push(`${maxOverdue} días de mora`);
    signals.push({ domain: "Billing", severity: sev, message: parts.join(", ") });
    score += sev === "high" ? 3 : 2;
  }

  // --- Support (derived from tickets) ---
  const tickets = dh.support?.tickets ?? [];
  const openCritical = tickets.filter((t) => t.severity === "critical" && (t.status ?? "open") !== "resolved").length;
  const slaBreaches = tickets.filter((t) => t.sla_breached).length;
  if (openCritical > 0 || slaBreaches > 0) {
    const sev = openCritical >= 2 || slaBreaches >= 1 ? "high" : "medium";
    const parts = [];
    if (openCritical) parts.push(`${openCritical} ticket(s) crítico(s)`);
    if (slaBreaches) parts.push(`${slaBreaches} incumplimiento(s) de SLA`);
    signals.push({ domain: "Support", severity: sev, message: parts.join(", ") });
    score += sev === "high" ? 3 : 2;
  }

  // --- Provisioning / renewal exposure ---
  const prov = dh.provisioning ?? {};
  const daysToRenewal = prov.days_to_renewal;
  if (typeof daysToRenewal === "number" && daysToRenewal <= 240) {
    signals.push({ domain: "Provisioning", severity: "medium", message: `Renovación en ${daysToRenewal} días` });
    score += 1;
  }

  // Count distinct domains that carry a real (non data-quality) risk signal.
  const riskDomains = new Set(
    signals.filter((s) => !(s.domain === "Consumption" && s.severity === "low")).map((s) => s.domain)
  );
  const affectedDomains = riskDomains.size;

  let status = STATUS.STABLE;
  if (score >= 6 || signals.some((s) => s.severity === "high")) status = STATUS.CRITICAL;
  else if (score >= 2) status = STATUS.WARNING;

  let priority = PRIORITY.LOW;
  if (affectedDomains >= 2 || status === STATUS.CRITICAL) priority = PRIORITY.HIGH;
  else if (status === STATUS.WARNING) priority = PRIORITY.MEDIUM;

  return { status, priority, score, signals, decline, affectedDomains };
}

/**
 * Findings "base" derivados SOLO de la heurística (sin IA), con la misma forma
 * que produce el agente. Sirve para que un cliente recién generado muestre un
 * análisis al instante; el agente IA lo reemplaza luego con uno más rico.
 */
export function buildHeuristicFindings(history) {
  const a = assess(history);
  const dh = history.domain_health ?? {};
  const evidence = a.signals.map((s) => `[${s.domain}] ${s.message}`);
  const domains = [...new Set(a.signals.filter((s) => !(s.domain === "Consumption" && s.severity === "low")).map((s) => s.domain))];
  const summary = a.status === "Stable"
    ? `${history.customer_name} se mantiene estable; sin señales críticas de deterioro.`
    : `${history.customer_name} en estado ${a.status} (prioridad ${a.priority}): ${evidence.slice(0, 3).join("; ") || "señales de riesgo detectadas"}.`;
  const days = dh.provisioning?.days_to_renewal;

  // Riesgos principales: señales reales (excluye las de calidad de dato, severidad baja).
  const risk_summary = a.signals
    .filter((s) => s.severity === "high" || s.severity === "medium")
    .map((s) => ({ domain: s.domain, risk: s.message, severity: s.severity }));

  const recommendations = {
    immediate: a.status === "Critical" ? ["Contactar al cliente y estabilizar los dominios en riesgo."] : [],
    short_term: a.status !== "Stable" ? ["Dar seguimiento a las señales detectadas."] : [],
    renewal: typeof days === "number" && days <= 240 ? ["Preparar estrategia de renovación anticipada."] : [],
  };

  // Resumen ejecutivo: salud actual + riesgos + próximo paso (versión heurística).
  const nextStep = recommendations.immediate[0] ?? recommendations.short_term[0] ?? recommendations.renewal[0] ?? "Continuar el monitoreo regular.";
  const executive_summary = a.status === "Stable"
    ? `${history.customer_name} se mantiene estable; sin riesgos materiales en los dominios monitoreados. Próximo paso: ${nextStep}`
    : `${history.customer_name} en estado ${a.status} (prioridad ${a.priority}). Riesgos principales: ${risk_summary.slice(0, 2).map((r) => r.risk).join("; ") || "señales de deterioro detectadas"}. Próximo paso: ${nextStep}`;

  return {
    status: a.status,
    priority: a.priority,
    customer_id: history.customer_id,
    customer_name: history.customer_name,
    summary,
    executive_summary,
    risk_summary,
    root_cause: {
      explanation: a.status === "Stable"
        ? "Sin deterioro material en los dominios monitoreados."
        : `Deterioro en ${domains.join(", ") || "uno o más dominios"} según las señales detectadas.`,
      evidence,
      affected_domains: domains,
      timeline_correlation: "Correlación detallada pendiente del análisis IA.",
    },
    contract_review: { breached_clauses: [], at_risk_obligations: [], escalation_required: [] },
    policy_review: { violations: [], required_actions: [], compliance_risks: [] },
    recommendations,
    heuristic_only: true,
  };
}

export { STATUS, PRIORITY };
