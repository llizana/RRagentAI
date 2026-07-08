/**
 * Health Comparison Service (EPIC-04 · STORY-02).
 *
 * Compara el Customer Health Record actual con el anterior y detecta cambios
 * significativos + la tendencia de salud. Solo apoya al motor (`analysis.js`):
 * no calcula salud, solo interpreta la evolución entre dos evaluaciones.
 * Función pura (sin IO).
 */

export const HealthTrend = Object.freeze({
  IMPROVING: "improving",
  STABLE: "stable",
  DETERIORATING: "deteriorating",
});

export const ChangeType = Object.freeze({
  HEALTH_IMPROVED: "health_improved",
  HEALTH_DETERIORATED: "health_deteriorated",
  DOMAIN_IMPROVED: "domain_improved",
  DOMAIN_DETERIORATED: "domain_deteriorated",
  NO_SIGNIFICANT_CHANGE: "no_significant_change",
});

// Variación mínima del Health Score para considerarse un cambio significativo.
const SCORE_THRESHOLD = 5;
const DOMAIN_RANK = Object.freeze({ stable: 0, warning: 1, critical: 2 });
const rank = (status) => DOMAIN_RANK[status ?? "stable"] ?? 0;

/**
 * @param {object|null} previous  Customer Health Record anterior (o null si es la primera evaluación)
 * @param {object} current        Customer Health Record actual
 * @returns {{ previousHealthScore:number|null, healthScoreDelta:number|null,
 *   healthTrend:string, changes:Array<object> }}
 */
export function compareHealth(previous, current) {
  if (!previous) {
    // Primera evaluación: no hay con qué comparar.
    return { previousHealthScore: null, healthScoreDelta: null, healthTrend: HealthTrend.STABLE, changes: [] };
  }

  const prevScore = previous.healthScore;
  const curScore = current.healthScore;
  const delta = curScore - prevScore;
  const changes = [];

  let healthTrend = HealthTrend.STABLE;
  if (delta >= SCORE_THRESHOLD) {
    healthTrend = HealthTrend.IMPROVING;
    changes.push({ type: ChangeType.HEALTH_IMPROVED, from: prevScore, to: curScore });
  } else if (delta <= -SCORE_THRESHOLD) {
    healthTrend = HealthTrend.DETERIORATING;
    changes.push({ type: ChangeType.HEALTH_DETERIORATED, from: prevScore, to: curScore });
  }

  // Comparación por dominio (incluye dominios que aparecen o desaparecen).
  const domains = new Set([
    ...Object.keys(previous.domainHealth ?? {}),
    ...Object.keys(current.domainHealth ?? {}),
  ]);
  for (const domain of domains) {
    const from = previous.domainHealth?.[domain] ?? "stable";
    const to = current.domainHealth?.[domain] ?? "stable";
    if (rank(to) > rank(from)) {
      changes.push({ type: ChangeType.DOMAIN_DETERIORATED, domain, from, to });
    } else if (rank(to) < rank(from)) {
      changes.push({ type: ChangeType.DOMAIN_IMPROVED, domain, from, to });
    }
  }

  if (changes.length === 0) changes.push({ type: ChangeType.NO_SIGNIFICANT_CHANGE });

  return { previousHealthScore: prevScore, healthScoreDelta: delta, healthTrend, changes };
}
