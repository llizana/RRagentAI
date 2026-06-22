import { listCustomers, getHistory, getFindings } from "./dataStore.js";
import { assess, PRIORITY } from "./analysis.js";

const PRIORITY_RANK = { [PRIORITY.HIGH]: 3, [PRIORITY.MEDIUM]: 2, [PRIORITY.LOW]: 1 };

/** Single-line recommended action, preferring AI findings over a heuristic default. */
function recommendedAction(findings, signals) {
  const immediate = findings?.recommendations?.immediate;
  if (immediate?.length) return immediate[0];
  if (findings?.contract_review?.escalation_required?.length) {
    return findings.contract_review.escalation_required[0];
  }
  if (signals.some((s) => s.domain === "Billing")) return "Escalate to Billing Team";
  if (signals.some((s) => s.domain === "Support")) return "Engage dedicated support engineer";
  return "Schedule retention review";
}

/**
 * Build a prioritized portfolio watchlist. Heuristics drive priority and the
 * reasons; persisted AI findings enrich the recommended action when present.
 */
export function buildWatchlist() {
  const entries = listCustomers().map((id) => {
    const history = getHistory(id);
    const { status, priority, signals } = assess(history);
    const findings = getFindings(id);
    return {
      id,
      customer: history.customer_name,
      status,
      priority,
      reasons: signals.map((s) => s.message),
      recommendedAction: recommendedAction(findings, signals),
      analyzed: Boolean(findings),
    };
  });

  return entries
    .filter((e) => e.priority !== PRIORITY.LOW || e.status !== "Stable")
    .sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]);
}
