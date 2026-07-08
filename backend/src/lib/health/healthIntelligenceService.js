import { getHistory, getFindings, saveFindings } from "../dataStore.js";
import { buildHeuristicFindings } from "../analysis.js";
import { evaluateCustomerHealth } from "./healthEvaluationService.js";
import { analyzeCustomer } from "../agent.js";
import { EvaluationSource } from "./timelineService.js";
import { refreshQueueEntry } from "../workqueue/queueService.js";
import { registerActivity, ActivityCategory, ActivityStatus } from "../activity/activityService.js";

/**
 * Customer Health Intelligence Pipeline (EPIC-04 · STORY-05).
 *
 * Integra los componentes del Customer Health Engine en un único flujo ordenado.
 * NO es un motor analítico nuevo: orquesta los servicios existentes (evaluación,
 * detección de cambios, timeline, findings) reutilizando analysis.js y agent.js.
 *
 * Orden obligatorio:
 *   1. Cargar información del cliente
 *   2. Evaluar salud
 *   3. Comparar con la evaluación anterior
 *   4. Actualizar el timeline
 *   5. Generar findings
 *   6. Generar recomendaciones
 *   7. Persistir resultados
 */

/**
 * Pipeline determinista (sin IA): record + detección de cambios + timeline +
 * findings heurísticos. Síncrono. Apto para ejecución autónoma (scheduler).
 * @returns {{record:object, findings:object}|null}
 */
export function evaluateIntelligence(customerId, source = EvaluationSource.SYSTEM) {
  const history = getHistory(customerId);
  if (!history) return null;
  // Pasos 2-4 + persistir record y timeline.
  const record = evaluateCustomerHealth(customerId, source);
  // Pasos 5-6: findings heurísticos SOLO si no hay un análisis LLM vigente.
  // Si ya existe un análisis completo (heuristic_only !== true), lo preservamos.
  const existing = getFindings(customerId);
  const hasLLM   = existing && existing.heuristic_only !== true;
  const findings = hasLLM
    ? existing
    : saveFindings(customerId, buildHeuristicFindings(history));
  // EPIC-05: proyección operativa — la cola se refresca tras cada evaluación.
  refreshQueueEntry(customerId);
  // EPIC-07: evento de actividad de plataforma (observabilidad).
  registerActivity({
    category: ActivityCategory.CUSTOMER_HEALTH,
    event: "Customer Health evaluated",
    description: `${record.customerName ?? customerId}: ${record.status} (score ${record.healthScore})`,
    customerId,
    customerName: record.customerName ?? null,
    status: ActivityStatus.SUCCESS,
    source: "health-engine",
  });
  return { record, findings };
}

/**
 * Pipeline completo: núcleo determinista + findings de IA encima, con
 * degradación elegante si el proveedor de IA no está disponible (los findings
 * heurísticos ya quedaron persistidos; salud y timeline también).
 * `analyze` es inyectable para pruebas.
 * @returns {Promise<{record:object, findings:object}|null>}
 */
export async function runHealthIntelligence(customerId, { lang = "es", source = EvaluationSource.SYSTEM, analyze = analyzeCustomer } = {}) {
  const base = evaluateIntelligence(customerId, source);
  if (!base) return null;
  let findings = base.findings;
  try {
    findings = await analyze(customerId, lang); // mejora con IA (persiste vía saveFindings)
  } catch {
    // Proveedor IA no disponible → se conserva el findings heurístico ya persistido.
  }
  return { record: base.record, findings };
}
