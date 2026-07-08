import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { listCustomers, getHistory, getContract, getPoliciesText, getFindings, getAssignment } from "../dataStore.js";
import { assess } from "../analysis.js";
import { getLatestEvaluation } from "../health/timelineService.js";

/**
 * Skill: Customer-Scoped Q&A
 *
 * Encapsulates the agent's conversational behaviour when assigned to a single
 * customer. The identity and operating rules live in editable markdown files
 * (customer-scoped-qa.md / portfolio-qa.md) so they are easy to read and tweak
 * without touching code; this module loads them and injects the live customer
 * context (health history, contract, policies, latest findings). Mirrors the
 * "Skills" component of the future Agent Core (SDD §14, Phase 4).
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const readPrompt = (file) => readFileSync(join(__dirname, file), "utf-8").trim();

const SCOPED_TEMPLATE = readPrompt("customer-scoped-qa.md");

function buildContext(customerId, history) {
  const parts = [
    `## Customer Health History (JSON)\n\`\`\`json\n${JSON.stringify(history, null, 2)}\n\`\`\``,
    `## Customer Contract\n${getContract(customerId) ?? "_No contract on file._"}`,
    `## Policy Knowledge Base\n${getPoliciesText() || "_No policies on file._"}`,
  ];
  const findings = getFindings(customerId);
  if (findings) {
    parts.push(`## Latest Agent Findings (JSON)\n\`\`\`json\n${JSON.stringify(findings, null, 2)}\n\`\`\``);
  }
  return parts.join("\n\n");
}

/**
 * Build the scoped system prompt for a customer.
 * @returns {string | null} the prompt, or null if the customer is unknown.
 */
export function buildCustomerScopedPrompt(customerId) {
  const history = getHistory(customerId);
  if (!history) return null;
  const name = history.customer_name;
  const rules = SCOPED_TEMPLATE.replaceAll("{{CUSTOMER_NAME}}", name);
  return [rules, `## Context for ${name}`, buildContext(customerId, history)].join("\n\n");
}

// Fallback prompt for the unscoped (portfolio-wide) chat.
export const PORTFOLIO_PROMPT = readPrompt("portfolio-qa.md");

/**
 * Portfolio-level context: a summary line per customer (status, priority,
 * value, renewal, signals, AI summary). Lets the general chat answer about
 * which customers are at risk, comparisons, priorities, and resolve references
 * like "the first option" or "the critical client".
 */

/**
 * Devuelve los ids de clientes mencionados en el mensaje (por id, nombre
 * completo o primer token del nombre). Limita a 2 para acotar el contexto.
 */
export function mentionedCustomerIds(message) {
  const m = String(message || "").toLowerCase();
  const tokens = new Set(m.split(/[^a-z0-9-]+/).filter(Boolean));
  return listCustomers()
    .filter((id) => {
      const h = getHistory(id);
      const name = String(h?.customer_name || "").toLowerCase();
      const first = name.split(/\s+/)[0] || "";
      return tokens.has(id) || (name && m.includes(name)) || (first.length >= 3 && tokens.has(first));
    })
    .slice(0, 2);
}

/** Contexto comprimido de un cliente — solo los datos relevantes para responder preguntas. */
function slimCustomerContext(id) {
  const h = getHistory(id);
  const dh = h.domain_health ?? {};
  const a = assess(h);

  // Facturación: facturas recientes + disputas abiertas
  const invoices = (dh.billing?.invoices ?? []).slice(-6).map((inv) =>
    `  ${inv.invoice_id}: ${inv.issue_date}→${inv.due_date} $${inv.amount} [${inv.status}${inv.days_overdue ? ` ${inv.days_overdue}d mora` : ""}]`
  );
  const disputes = (dh.billing?.disputes ?? []).filter((d) => d.status === "open").map((d) =>
    `  ${d.dispute_id}: $${d.amount} — ${d.reason} [${d.status}]`
  );

  // Soporte: tickets abiertos/escalados
  const tickets = (dh.support?.tickets ?? []).filter((t) => t.status !== "resolved").map((t) =>
    `  ${t.ticket_id}: ${t.subject} [${t.severity}/${t.status}${t.sla_breached ? " SLA-breach" : ""}]`
  );

  // Consumo: últimos 6 meses
  const readings = (dh.consumption?.rollup_monthly ?? []).slice(-6).map((r) =>
    `  ${r.period}: ${r.consumed} (${r.reliable ? "real" : "estimado"})`
  );

  // Provisioning: medidores
  const meters = (dh.provisioning?.service_points ?? []).flatMap((sp) =>
    (sp.meters ?? []).map((m) => `  ${m.meter_id} [${m.status}]`)
  );

  const lines = [
    `### ${h.customer_name} (id: ${id})`,
    `Perfil: ${h.customer_profile?.segment}, ${h.customer_profile?.account_tier}, AM ${h.customer_profile?.account_manager}`,
    `Estado: ${a.status} | Prioridad: ${a.priority} | Señales: ${(a.signals ?? []).map((s) => s.message).join("; ") || "ninguna"}`,
    `Contrato: ${h.current_contract?.product}, $${h.current_contract?.annual_value?.toLocaleString("en-US") ?? "?"}/año, vence ${h.current_contract?.end_date}, renovación en ${dh.provisioning?.days_to_renewal ?? "?"} días`,
  ];
  if (invoices.length)  lines.push(`Facturas recientes:\n${invoices.join("\n")}`);
  if (disputes.length)  lines.push(`Disputas abiertas:\n${disputes.join("\n")}`);
  if (tickets.length)   lines.push(`Tickets activos:\n${tickets.join("\n")}`);
  if (readings.length)  lines.push(`Consumo mensual:\n${readings.join("\n")}`);
  if (meters.length)    lines.push(`Medidores:\n${meters.join("\n")}`);

  const f = getFindings(id);
  if (f?.summary)       lines.push(`Findings IA: ${f.summary}`);
  if (f?.root_cause?.explanation) lines.push(`Causa raíz: ${f.root_cause.explanation}`);
  if (f?.recommendations?.immediate?.length)
    lines.push(`Acciones inmediatas: ${f.recommendations.immediate.map((r) => r.action).join("; ")}`);

  // Contactos del cliente
  const contacts = h.contacts ?? [];
  if (contacts.length) {
    const ctLines = contacts.map((c) =>
      `  ${c.role} — **${c.name}** (${c.title}, ${c.department}) | ✉ ${c.email} | ☎ ${c.phone}${c.reports_to ? ` | Reporta a: ${c.reports_to}` : ""} | ${c.notes}`
    );
    lines.push(`Contactos del cliente:\n${ctLines.join("\n")}`);
  }

  return lines.join("\n");
}

/** Datos comprimidos de los clientes en foco (history + contrato + findings). */
export function buildCustomerDeepContext(ids) {
  return ids.map(slimCustomerContext).join("\n\n");
}

function healthScoreOf(id) {
  return getLatestEvaluation(id)?.healthScore ?? 100;
}

function customerRow(id) {
  const h = getHistory(id);
  const a = assess(h);
  const dh = h.domain_health ?? {};
  const signals = (a.signals ?? []).map((s) => s.message).join("; ");
  const f = getFindings(id);
  const value = h.current_contract?.annual_value;
  const score = healthScoreOf(id);
  return `- ${h.customer_name} (id: ${id}) — score ${score}/100, estado ${a.status}, prioridad ${a.priority}, valor anual ${value ? `$${value.toLocaleString("en-US")}` : "?"}, renovación en ${dh.provisioning?.days_to_renewal ?? "?"} días. Señales: ${signals || "ninguna"}.${f?.summary ? ` Resumen IA: ${f.summary}` : ""}`;
}

function sortByScore(ids) {
  return [...ids].sort((a, b) => healthScoreOf(a) - healthScoreOf(b));
}

/**
 * Contexto del portafolio separado en TRES grupos según la asignación:
 *  - "Tu portafolio": clientes asignados al usuario (owner).
 *  - "Disponibles": sin asignar — el usuario puede tomarlos.
 *  - "Tomados por otros": los trabaja otro usuario → NO ofrecerlos para tomar.
 */
/** Devuelve los IDs asignados al usuario, ordenados por urgencia. */
export function getPortfolioIds(owner) {
  const mine = [];
  for (const id of listCustomers()) {
    if (owner && getAssignment(id) === owner) mine.push(id);
  }
  return sortByScore(mine);
}

export function buildPortfolioContext(owner) {
  const mine = [], available = [], taken = [];
  for (const id of listCustomers()) {
    const a = getAssignment(id);
    if (owner && a === owner) mine.push(id);
    else if (!a) available.push(id);
    else taken.push(id);
  }
  const fmt = (arr) => (arr.length ? sortByScore(arr).map(customerRow).join("\n") : "  (ninguno)");
  // Limitar disponibles y tomados para no exceder el contexto
  const availableLimited = sortByScore(available).slice(0, 10);
  const takenLimited = sortByScore(taken).slice(0, 5);
  const availableFmt = availableLimited.length
    ? availableLimited.map(customerRow).join("\n") + (available.length > 20 ? `\n  ... y ${available.length - 20} más disponibles` : "")
    : "  (ninguno)";
  const takenFmt = takenLimited.length
    ? takenLimited.map((id) => `${customerRow(id)} [YA TOMADO POR: ${getAssignment(id)}]`).join("\n") + (taken.length > 10 ? `\n  ... y ${taken.length - 10} más tomados por otros` : "")
    : "  (ninguno)";
  return [
    `### TU PORTAFOLIO — asignados a ti (${mine.length})`,
    fmt(mine),
    "",
    `### DISPONIBLES — sin tomar, el usuario puede tomarlos (${available.length} total, mostrando 10 más urgentes)`,
    availableFmt,
    "",
    `### YA TOMADOS POR OTROS USUARIOS — NO ofrecerlos para tomar (${taken.length} total, mostrando 5 más urgentes)`,
    takenFmt,
  ].join("\n");
}
