import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { listCustomers, getHistory, getContract, getPoliciesText, getFindings, getAssignment } from "../dataStore.js";
import { assess } from "../analysis.js";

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

/** Datos crudos completos (history + contrato + findings) de los ids dados. */
export function buildCustomerDeepContext(ids) {
  return ids
    .map((id) => {
      const h = getHistory(id);
      const c = getContract(id);
      const f = getFindings(id);
      return [
        `### ${h.customer_name} (id: ${id}) — DATOS CRUDOS (customer-health-history.json)`,
        "```json",
        JSON.stringify(h, null, 2),
        "```",
        c ? `Contrato:\n${c}` : "",
        f ? `Findings:\n\`\`\`json\n${JSON.stringify(f, null, 2)}\n\`\`\`` : "",
      ].filter(Boolean).join("\n");
    })
    .join("\n\n");
}

function customerRow(id) {
  const h = getHistory(id);
  const a = assess(h);
  const dh = h.domain_health ?? {};
  const signals = (a.signals ?? []).map((s) => s.message).join("; ");
  const f = getFindings(id);
  const value = h.current_contract?.annual_value;
  return `- ${h.customer_name} (id: ${id}) — estado ${a.status}, prioridad ${a.priority}, valor anual ${value ? `$${value.toLocaleString("en-US")}` : "?"}, renovación en ${dh.provisioning?.days_to_renewal ?? "?"} días. Señales: ${signals || "ninguna"}.${f?.summary ? ` Resumen IA: ${f.summary}` : ""}`;
}

/**
 * Contexto del portafolio separado en TRES grupos según la asignación:
 *  - "Tu portafolio": clientes asignados al usuario (owner).
 *  - "Disponibles": sin asignar — el usuario puede tomarlos.
 *  - "Tomados por otros": los trabaja otro usuario → NO ofrecerlos para tomar.
 */
export function buildPortfolioContext(owner) {
  const mine = [], available = [], taken = [];
  for (const id of listCustomers()) {
    const a = getAssignment(id);
    if (owner && a === owner) mine.push(id);
    else if (!a) available.push(id);
    else taken.push(id);
  }
  const fmt = (arr) => (arr.length ? arr.map(customerRow).join("\n") : "  (ninguno)");
  const takenFmt = taken.length
    ? taken.map((id) => `${customerRow(id)} [YA TOMADO POR: ${getAssignment(id)}]`).join("\n")
    : "  (ninguno)";
  return [
    `### TU PORTAFOLIO — asignados a ti (${mine.length})`,
    fmt(mine),
    "",
    `### DISPONIBLES — sin tomar, el usuario puede tomarlos (${available.length})`,
    fmt(available),
    "",
    `### YA TOMADOS POR OTROS USUARIOS — los trabaja otro, NO ofrecerlos para tomar (${taken.length})`,
    takenFmt,
  ].join("\n");
}
