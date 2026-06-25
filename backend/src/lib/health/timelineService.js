import { randomUUID } from "node:crypto";
import { getHealthTimeline, saveHealthTimeline } from "../dataStore.js";

/**
 * Customer Health Timeline Service (EPIC-04 · STORY-03).
 *
 * Memoria histórica del Customer Health Engine: cada evaluación añade UN evento
 * inmutable. La línea de tiempo es append-only — los eventos existentes nunca se
 * modifican. NO recalcula salud: solo almacena el resultado de las evaluaciones.
 *
 * Persistencia: un archivo por cliente (vía dataStore). Los eventos se guardan
 * en orden de inserción; la recuperación los devuelve del más reciente al más
 * antiguo (Regla 3: newest-first en la UI).
 */

export const EvaluationSource = Object.freeze({
  SCHEDULER: "scheduler",
  MANUAL: "manual",
  SYSTEM: "system",
});

/** Construye un evento de timeline (inmutable) a partir de un Health Record. */
export function buildTimelineEvent(record, source = EvaluationSource.SYSTEM) {
  return {
    eventId: randomUUID(),
    customerId: record.customerId,
    evaluatedAt: record.evaluatedAt,
    healthScore: record.healthScore,
    status: record.status,
    healthTrend: record.healthTrend ?? "stable",
    domainHealth: record.domainHealth ?? {},
    changes: record.changes ?? [],
    source,
  };
}

/**
 * Añade un evento al timeline del cliente y lo persiste (append-only).
 * @returns {object} el evento creado.
 */
export function appendTimelineEvent(customerId, record, source = EvaluationSource.SYSTEM) {
  const event = buildTimelineEvent(record, source);
  const events = getHealthTimeline(customerId); // orden de inserción
  events.push(event); // nunca modifica los existentes
  saveHealthTimeline(customerId, events);
  return event;
}

/** Timeline del cliente, del evento más reciente al más antiguo. */
export function getTimeline(customerId) {
  return [...getHealthTimeline(customerId)].reverse();
}

/** Última evaluación (evento más reciente), o null. */
export function getLatestEvaluation(customerId) {
  const events = getHealthTimeline(customerId);
  return events[events.length - 1] ?? null;
}

/** Evaluación anterior (penúltimo evento), o null. */
export function getPreviousEvaluation(customerId) {
  const events = getHealthTimeline(customerId);
  return events[events.length - 2] ?? null;
}
