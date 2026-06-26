import { getClient, getModel, jsonModeEnabled } from "./providers.js";
import { getRuntimeParams } from "./configuration/aiConfigurationService.js";
import { addUsage } from "./usage.js";
import { getHistory, getContract, getPoliciesText, saveFindings, getHealthRecord } from "./dataStore.js";
import { assess, buildHeuristicFindings } from "./analysis.js";
import { buildHealthRecord } from "./health/healthEvaluationService.js";
import { compareHealth } from "./health/healthComparisonService.js";
import { getTimeline } from "./health/timelineService.js";

const AGENT_SYSTEM_PROMPT = `You are the Renewal & Retention Agent for a utilities/energy company.
Your mission: identify customer deterioration and recommend compliant retention actions.

You are given a customer's Health History (JSON), their Contract (Markdown) and the Policy Knowledge Base (Markdown).
Analyze them and respond with a single JSON object with EXACTLY this shape:

{
  "status": "Stable" | "Warning" | "Critical",
  "priority": "Low" | "Medium" | "High",
  "summary": string,                         // 1-2 sentence portfolio-manager summary
  "executive_summary": string,               // Customer-Success exec summary: current health, what changed, why, and what to do next
  "risk_summary": [                          // the most important business risks, most important first
    { "domain": string, "risk": string, "severity": "high" | "medium" | "low" }
  ],
  "root_cause": {
    "explanation": string,                   // why is this customer deteriorating
    "evidence": string[],                    // concrete data points from the history
    "affected_domains": string[],            // e.g. ["Consumption","Billing","Support"]
    "timeline_correlation": string           // how the timeline events connect
  },
  "contract_review": {
    "breached_clauses": [{ "clause": string, "detail": string }],
    "at_risk_obligations": [{ "clause": string, "detail": string }],
    "escalation_required": string[]
  },
  "policy_review": {
    "violations": [{ "policy": string, "detail": string }],
    "required_actions": string[],
    "compliance_risks": string[]
  },
  "recommendations": {
    "immediate": string[],
    "short_term": string[],
    "renewal": string[]
  }
}

Rules:
- Ground every finding in the provided data; cite clause ids (e.g. B-2) and policy ids (e.g. BP-3) where relevant.
- Never invent facts not supported by the inputs.
- Recommendations must respect the contract's commercial restrictions and the retention policy.
- Output ONLY the JSON object, no prose.

Reading the data (schema 2.0):
- Consumption is per-meter "readings" plus a "rollup_monthly". Each reading has a "read_status"
  (actual | estimated | failed | no_read) and "observations". Treat a decline as REAL deterioration
  ONLY when based on reliable readings; if recent readings are estimated/no_read (broken meter, no
  access), say the decline is inconclusive and recommend regularizing the measurement first.
- Entities are linked by id: dispute.invoice_id → invoice, invoice.reading_refs → reading,
  ticket.related_to → invoice/dispute/meter/service_point. Trace and cite these ids.
- The timeline is an event log: use "impact" (positive/negative/neutral) to judge trajectory, and
  the future-dated events (status "scheduled"/"due", e.g. contract.notice_deadline) to recommend
  proactive, time-bound actions before the renewal.`;

/** Parse model output as JSON, tolerating markdown fences or surrounding prose. */
function parseJson(raw) {
  const cleaned = raw.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function buildUserPrompt(history, contract, policiesText, healthContext) {
  const sections = [
    "## Customer Health History (JSON)",
    "```json",
    JSON.stringify(history, null, 2),
    "```",
    "",
  ];
  // Customer Health Intelligence (EPIC-04): current evaluation + change detection
  // + recent timeline, so the agent grounds findings in how health is evolving.
  if (healthContext) {
    sections.push(
      "## Customer Health Intelligence (current evaluation, score, trend and changes vs the previous evaluation)",
      "```json",
      JSON.stringify(healthContext.record, null, 2),
      "```",
      "",
      "## Recent Customer Health Timeline (newest first)",
      "```json",
      JSON.stringify(healthContext.timeline ?? [], null, 2),
      "```",
      "",
    );
  }
  sections.push(
    "## Customer Contract (Markdown)",
    contract ?? "_No contract on file._",
    "",
    "## Policy Knowledge Base (Markdown)",
    policiesText || "_No policies on file._",
  );
  return sections.join("\n");
}

/**
 * Run the AI agent for a single customer. Returns structured findings and
 * persists them to disk. Falls back to heuristic-only findings if the model
 * call fails for a reason other than a missing key.
 */
export async function analyzeCustomer(id, lang = "es") {
  const history = getHistory(id);
  if (!history) throw new Error(`Unknown customer: ${id}`);

  const contract = getContract(id);
  const policiesText = getPoliciesText();
  const heuristic = assess(history);

  // Customer Health Intelligence context: current record + changes vs previous + recent timeline.
  const currentRecord = buildHealthRecord(history);
  const comparison = compareHealth(getHealthRecord(id), currentRecord);
  const healthContext = { record: { ...currentRecord, ...comparison }, timeline: getTimeline(id).slice(0, 5) };

  const client = getClient();
  const model = getModel();
  const langDirective = `\n\nLanguage: write ALL natural-language fields (summary, executive_summary, risk_summary[].risk, root_cause.*, contract_review.*, policy_review.*, recommendations.*) in ${lang === "en" ? "English" : "Spanish"}. Keep JSON keys, clause ids and policy ids unchanged.`;
  const messages = [
    { role: "system", content: AGENT_SYSTEM_PROMPT + langDirective },
    { role: "user", content: buildUserPrompt(history, contract, policiesText, healthContext) },
  ];

  const runtime = getRuntimeParams(); // EPIC-09: parámetros configurables aplicados a la llamada real
  let completion;
  try {
    completion = await client.chat.completions.create({
      model,
      ...runtime,
      ...(jsonModeEnabled() ? { response_format: { type: "json_object" } } : {}),
      messages,
    });
  } catch (err) {
    // Retry without JSON mode for proxies that reject response_format.
    if (jsonModeEnabled()) {
      completion = await client.chat.completions.create({ model, ...runtime, messages });
    } else {
      throw err;
    }
  }
  addUsage(model, completion?.usage);

  const raw = completion.choices[0]?.message?.content ?? "{}";
  const findings = parseJson(raw);
  if (!findings) throw new Error("El modelo devolvió un JSON inválido.");

  // Trust the deterministic heuristic for status/priority so the dashboard and
  // watchlist stay consistent regardless of model variability.
  findings.status = heuristic.status;
  findings.priority = heuristic.priority;
  findings.customer_id = history.customer_id;
  findings.customer_name = history.customer_name;

  // Garantiza los campos de inteligencia nuevos aunque el modelo los omita.
  const fb = buildHeuristicFindings(history);
  if (!findings.executive_summary) findings.executive_summary = fb.executive_summary;
  if (!Array.isArray(findings.risk_summary)) findings.risk_summary = fb.risk_summary;

  return saveFindings(id, findings);
}
