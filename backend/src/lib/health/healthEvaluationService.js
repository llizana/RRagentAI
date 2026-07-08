import { getHistory, saveHealthRecord, getHealthRecord } from "../dataStore.js";
import { assess } from "../analysis.js";
import { compareHealth } from "./healthComparisonService.js";
import { appendTimelineEvent, EvaluationSource } from "./timelineService.js";

/**
 * Customer Health Evaluation Service (EPIC-04 · STORY-01).
 *
 * Organiza la salida del Customer Health Engine (`analysis.js`) en un Customer
 * Health Record completo: Health Score, estado, salud por dominio y timestamp.
 * NO reemplaza al motor: reutiliza `assess()` (que sigue siendo la única fuente
 * de verdad analítica). Sin detección de cambios, timeline, findings ni
 * recommendations (stories posteriores).
 */

// Penalización al Health Score por severidad de señal (0 = sano, 100 = perfecto).
const SEVERITY_PENALTY = Object.freeze({ high: 25, medium: 12, low: 4 });

// Estado de un dominio según la peor severidad observada en él.
const SEVERITY_DOMAIN_STATUS = Object.freeze({ high: "critical", medium: "warning", low: "stable" });
const DOMAIN_RANK = Object.freeze({ stable: 0, warning: 1, critical: 2 });

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const worst = (a, b) => (DOMAIN_RANK[b] > DOMAIN_RANK[(a ?? "stable")] ? b : (a ?? "stable"));

/**
 * Construye el Customer Health Record a partir del history (reutiliza assess).
 * Función pura (sin IO).
 * @param {object} history
 * @returns {object} Customer Health Record
 */
export function buildHealthRecord(history) {
  const a = assess(history);
  const penalty = a.signals.reduce((sum, s) => sum + (SEVERITY_PENALTY[s.severity] ?? 0), 0);
  const healthScore = clamp(100 - penalty, 0, 100);

  const domainHealth = {};
  for (const s of a.signals) {
    domainHealth[s.domain] = worst(domainHealth[s.domain], SEVERITY_DOMAIN_STATUS[s.severity] ?? "stable");
  }

  return {
    customerId: history.customer_id,
    customerName: history.customer_name,
    healthScore,
    status: a.status,
    priority: a.priority,
    domainHealth,
    signals: a.signals,
    evaluatedAt: new Date().toISOString(),
  };
}

/**
 * Evalúa la salud de un cliente y persiste su Customer Health Record más
 * reciente, enriquecido con la detección de cambios respecto a la evaluación
 * anterior (tendencia + cambios), y añade un evento inmutable al timeline.
 * Devuelve el record, o null si el cliente no existe.
 * @param {string} customerId
 * @param {string} [source]  origen de la evaluación (scheduler/manual/system)
 * @returns {object|null}
 */
export function evaluateCustomerHealth(customerId, source = EvaluationSource.SYSTEM) {
  const history = getHistory(customerId);
  if (!history) return null;
  const previous = getHealthRecord(customerId); // record anterior (antes de sobrescribir)
  const current = buildHealthRecord(history);
  const comparison = compareHealth(previous, current); // { previousHealthScore, healthScoreDelta, healthTrend, changes }
  const record = saveHealthRecord(customerId, { ...current, ...comparison });
  appendTimelineEvent(customerId, record, source); // STORY-03: timeline append-only
  return record;
}
