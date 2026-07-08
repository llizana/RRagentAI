import { randomUUID } from "node:crypto";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { registerActivity, ActivityCategory as PlatformCategory, ActivityStatus as PlatformStatus } from "../activity/activityService.js";

/**
 * Recovery Activity Service (EPIC-06 · STORY-02).
 *
 * Registra el trabajo operativo que Customer Success ejecuta tras la asignación
 * de un cliente. Las actividades son registros OPERATIVOS: nunca modifican la
 * Customer Health Intelligence. Persistencia en un único JSON (mismo patrón que
 * el resto del proyecto).
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "..", "..", "data");
const FILE = join(DATA_DIR, "recovery-activities.json");

export const ActivityType = Object.freeze({
  CUSTOMER_CALL: "Customer Call",
  EXECUTIVE_MEETING: "Executive Meeting",
  EMAIL: "Email",
  BILLING_REVIEW: "Billing Review",
  TECHNICAL_INVESTIGATION: "Technical Investigation",
  CONTRACT_DISCUSSION: "Contract Discussion",
  INTERNAL_FOLLOWUP: "Internal Follow-up",
  OTHER: "Other",
});

export const ActivityStatus = Object.freeze({
  PLANNED: "Planned",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
});

const TYPES = new Set(Object.values(ActivityType));
const STATUSES = new Set(Object.values(ActivityStatus));

function read() {
  if (!existsSync(FILE)) return [];
  try {
    const arr = JSON.parse(readFileSync(FILE, "utf-8"));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function write(list) {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(FILE, JSON.stringify(list, null, 2));
  return list;
}

/** Todas las actividades de recuperación (para estadísticas de pipeline). */
export function getAllActivities() { return read(); }

/** Actividades de un cliente, de la más reciente a la más antigua. */
export function listActivities(customerId) {
  return read()
    .filter((a) => a.customerId === customerId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function getActivity(activityId) {
  return read().find((a) => a.id === activityId) ?? null;
}

/**
 * Crea una actividad de recuperación.
 * @throws {Error} si falta el título.
 */
export function createActivity(customerId, data = {}) {
  const title = String(data.title ?? "").trim();
  if (!title) throw new Error("title is required");
  const record = {
    id: randomUUID(),
    customerId,
    type: TYPES.has(data.type) ? data.type : ActivityType.OTHER,
    title,
    description: String(data.description ?? "").trim(),
    createdBy: data.createdBy ?? null,
    createdAt: new Date().toISOString(),
    relatedRecommendation: data.relatedRecommendation ?? null,
    status: STATUSES.has(data.status) ? data.status : ActivityStatus.PLANNED,
  };
  const list = read();
  list.push(record);
  write(list);
  // EPIC-07: evento de actividad de plataforma (observabilidad).
  registerActivity({
    category: PlatformCategory.RECOVERY,
    event: "Recovery activity logged",
    description: `${record.type}: ${record.title}`,
    customerId,
    status: PlatformStatus.INFO,
    source: "recovery",
  });
  return record;
}

/**
 * Actualiza una actividad (no cambia id/customerId/createdAt).
 * @returns {object|null} la actividad actualizada, o null si no existe.
 */
export function updateActivity(activityId, patch = {}) {
  const list = read();
  const idx = list.findIndex((a) => a.id === activityId);
  if (idx < 0) return null;
  const current = list[idx];
  const next = { ...current };
  if (patch.title !== undefined) next.title = String(patch.title).trim();
  if (patch.description !== undefined) next.description = String(patch.description).trim();
  if (patch.type !== undefined && TYPES.has(patch.type)) next.type = patch.type;
  if (patch.status !== undefined && STATUSES.has(patch.status)) next.status = patch.status;
  if (patch.relatedRecommendation !== undefined) next.relatedRecommendation = patch.relatedRecommendation;
  next.updatedAt = new Date().toISOString();
  list[idx] = next;
  write(list);
  return next;
}

/** Elimina una actividad. @returns {boolean} true si existía. */
export function deleteActivity(activityId) {
  const list = read();
  const next = list.filter((a) => a.id !== activityId);
  if (next.length === list.length) return false;
  write(next);
  return true;
}

/** Limpia el almacén (solo para pruebas). */
export function __resetActivities() {
  write([]);
}
