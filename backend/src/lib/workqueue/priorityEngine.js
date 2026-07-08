/**
 * Priority Engine (EPIC-05 · STORY-02).
 *
 * Determina la PRIORIDAD OPERATIVA de un cliente dentro de la cola de trabajo.
 * No evalúa la salud del cliente: prioriza la Customer Health Intelligence ya
 * generada. Función pura (sin IO). Independiente del Customer Health Engine.
 */

export const PriorityLevel = Object.freeze({
  CRITICAL: "Critical",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
});

// Base del score por nivel: garantiza que Critical > High > Medium > Low al ordenar.
const LEVEL_BASE = Object.freeze({ Critical: 400, High: 300, Medium: 200, Low: 100 });

/** Nivel según las reglas MVP (estado de salud + ventana de renovación). */
function levelFor(status, daysToRenewal) {
  if (status === "Critical") {
    if (daysToRenewal != null && daysToRenewal <= 30) return PriorityLevel.CRITICAL;
    return PriorityLevel.HIGH; // Critical (incl. renovación ≤90 y más allá) → High
  }
  if (status === "Warning") return PriorityLevel.MEDIUM;
  return PriorityLevel.LOW; // Stable
}

/** Urgencia por proximidad de renovación (renovación más cercana → más peso). */
function renewalUrgency(days) {
  if (days == null) return 0;
  if (days <= 30) return 40;
  if (days <= 90) return 25;
  if (days <= 180) return 10;
  return 0;
}

/** Peso por ingreso anual (mayor valor de negocio → ligero boost). */
function revenueWeight(annualValue) {
  const v = Number(annualValue) || 0;
  if (v >= 1_000_000) return 20;
  if (v >= 500_000) return 12;
  if (v >= 100_000) return 6;
  return 0;
}

/** Peso por segmento/tier del cliente. */
function tierWeight(tier) {
  const t = String(tier ?? "").toLowerCase();
  if (t === "enterprise" || t === "strategic") return 15;
  if (t === "commercial" || t === "business") return 8;
  return 0;
}

function severityWeight(severity) {
  if (severity === "high") return 25;
  if (severity === "medium") return 10;
  return 0;
}

/**
 * Calcula la prioridad operativa.
 * @param {{status:string, healthTrend?:string, daysToRenewal?:number|null,
 *   tier?:string, annualValue?:number, recommendationSeverity?:string|null}} ctx
 * @returns {{priority:string, priorityScore:number}}
 */
export function calculatePriority(ctx = {}) {
  const { status, healthTrend, daysToRenewal = null, tier, annualValue, recommendationSeverity } = ctx;
  const priority = levelFor(status, daysToRenewal);
  const priorityScore =
    LEVEL_BASE[priority] +
    renewalUrgency(daysToRenewal) +
    (healthTrend === "deteriorating" ? 30 : 0) +
    severityWeight(recommendationSeverity) +
    revenueWeight(annualValue) +
    tierWeight(tier);
  return { priority, priorityScore };
}

const LEVEL_ORDER = Object.freeze({ Critical: 4, High: 3, Medium: 2, Low: 1 });

/**
 * Ordena entradas por prioridad. El NIVEL manda (Critical primero, garantizado);
 * dentro del mismo nivel desempata el priorityScore (renovación, ingreso, tier…).
 * No muta el arreglo de entrada.
 */
export function rankQueue(entries = []) {
  return [...entries].sort((a, b) =>
    ((LEVEL_ORDER[b.priority] ?? 0) - (LEVEL_ORDER[a.priority] ?? 0)) ||
    ((b.priorityScore ?? 0) - (a.priorityScore ?? 0)),
  );
}
