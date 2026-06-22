import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { listCustomers, getHistory, getContract, getPoliciesText, getFindings } from "../dataStore.js";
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
export function buildPortfolioContext() {
  const rows = listCustomers().map((id) => {
    const h = getHistory(id);
    const a = assess(h);
    const dh = h.domain_health ?? {};
    const signals = (a.signals ?? []).map((s) => s.message).join("; ");
    const f = getFindings(id);
    const value = h.current_contract?.annual_value;
    return `- ${h.customer_name} (id: ${id}) — estado ${a.status}, prioridad ${a.priority}, valor anual ${value ? `$${value.toLocaleString("en-US")}` : "?"}, renovación en ${dh.provisioning?.days_to_renewal ?? "?"} días. Señales: ${signals || "ninguna"}.${f?.summary ? ` Resumen IA: ${f.summary}` : ""}`;
  });
  return rows.join("\n");
}
