import { randomUUID } from "node:crypto";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

/**
 * Follow-up Service (EPIC-06 · STORY-03).
 *
 * Planifica y sigue las acciones pendientes de recuperación. Los follow-ups son
 * artefactos OPERATIVOS de planificación: nunca modifican la Customer Health.
 * El estado "Overdue" es DERIVADO (fecha de vencimiento pasada y no
 * completado/cancelado), no se almacena para evitar datos obsoletos.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "..", "..", "data");
const FILE = join(DATA_DIR, "follow-ups.json");

export const FollowUpStatus = Object.freeze({
  PLANNED: "Planned",
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
});

const STATUSES = new Set(Object.values(FollowUpStatus));
const CLOSED = new Set([FollowUpStatus.COMPLETED, FollowUpStatus.CANCELLED]);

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

/** ¿El follow-up está vencido? (fecha pasada y no cerrado). Derivado. */
export function isOverdue(f, now = Date.now()) {
  if (!f?.dueDate || CLOSED.has(f.status)) return false;
  const due = new Date(f.dueDate).getTime();
  return !Number.isNaN(due) && due < now;
}

/** Decora con el flag `overdue` derivado. */
const decorate = (f) => ({ ...f, overdue: isOverdue(f) });

/** Follow-ups de un cliente: vencidos primero, luego por fecha de vencimiento. */
export function listFollowUps(customerId) {
  const rank = (f) => (f.overdue ? 0 : CLOSED.has(f.status) ? 2 : 1);
  return read()
    .filter((f) => f.customerId === customerId)
    .map(decorate)
    .sort((a, b) => rank(a) - rank(b) || String(a.dueDate ?? "9999").localeCompare(String(b.dueDate ?? "9999")));
}

/** Follow-ups vencidos de un cliente. */
export function listOverdue(customerId) {
  return listFollowUps(customerId).filter((f) => f.overdue);
}

export function getFollowUp(followUpId) {
  const f = read().find((x) => x.id === followUpId);
  return f ? decorate(f) : null;
}

/** Crea un follow-up. @throws si falta el título. */
export function createFollowUp(customerId, data = {}) {
  const title = String(data.title ?? "").trim();
  if (!title) throw new Error("title is required");
  const record = {
    id: randomUUID(),
    customerId,
    source: data.source === "ai" ? "ai" : "user",
    relatedActivity: data.relatedActivity ?? null,
    title,
    description: String(data.description ?? "").trim(),
    dueDate: data.dueDate ?? null,
    assignedExecutive: data.assignedExecutive ?? null,
    status: STATUSES.has(data.status) ? data.status : FollowUpStatus.PLANNED,
    completionDate: null,
    notes: String(data.notes ?? "").trim(),
    createdAt: new Date().toISOString(),
  };
  const list = read();
  list.push(record);
  write(list);
  return decorate(record);
}

/**
 * Actualiza un follow-up. Al pasar a Completed fija completionDate.
 * @returns {object|null}
 */
export function updateFollowUp(followUpId, patch = {}) {
  const list = read();
  const idx = list.findIndex((f) => f.id === followUpId);
  if (idx < 0) return null;
  const next = { ...list[idx] };
  if (patch.title !== undefined) next.title = String(patch.title).trim();
  if (patch.description !== undefined) next.description = String(patch.description).trim();
  if (patch.dueDate !== undefined) next.dueDate = patch.dueDate;
  if (patch.assignedExecutive !== undefined) next.assignedExecutive = patch.assignedExecutive;
  if (patch.relatedActivity !== undefined) next.relatedActivity = patch.relatedActivity;
  if (patch.notes !== undefined) next.notes = String(patch.notes).trim();
  if (patch.status !== undefined && STATUSES.has(patch.status)) next.status = patch.status;
  if (next.status === FollowUpStatus.COMPLETED && !next.completionDate) next.completionDate = new Date().toISOString();
  next.updatedAt = new Date().toISOString();
  list[idx] = next;
  write(list);
  return decorate(next);
}

/** Marca un follow-up como completado. */
export function completeFollowUp(followUpId) {
  return updateFollowUp(followUpId, { status: FollowUpStatus.COMPLETED });
}

/** Elimina un follow-up. @returns {boolean} */
export function deleteFollowUp(followUpId) {
  const list = read();
  const next = list.filter((f) => f.id !== followUpId);
  if (next.length === list.length) return false;
  write(next);
  return true;
}

/**
 * Sincroniza los follow-ups generados por IA para un cliente.
 * Elimina los anteriores de source "ai" y crea los nuevos desde
 * recommendations.immediate. Los items de source "user" no se tocan.
 */
export function syncAiFollowUps(customerId, immediateActions = []) {
  const list = read();
  const kept = list.filter((f) => !(f.customerId === customerId && f.source === "ai"));
  const newItems = immediateActions.map((text) => ({
    id: randomUUID(),
    customerId,
    source: "ai",
    relatedActivity: null,
    title: String(text).trim(),
    description: "",
    dueDate: null,
    assignedExecutive: null,
    status: FollowUpStatus.PLANNED,
    completionDate: null,
    notes: "",
    createdAt: new Date().toISOString(),
  }));
  write([...kept, ...newItems]);
}

/** Limpia el almacén (solo para pruebas). */
export function __resetFollowUps() {
  write([]);
}
