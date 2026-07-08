import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { getAssignment as getOwner, setAssignment as setOwner, clearAssignment as clearOwner } from "../dataStore.js";
import { getQueueEntry } from "./queueService.js";
import { registerActivity, ActivityCategory, ActivityStatus } from "../activity/activityService.js";

/**
 * Assignment Service (EPIC-05 · STORY-03).
 *
 * Transfiere la propiedad operativa de un cliente de la cola a un ejecutivo de
 * Customer Success. Es una acción OPERATIVA: nunca modifica la Customer Health
 * Intelligence (solo lectura). Reutiliza el mecanismo de propiedad existente
 * (assignments.json) como única fuente de propietario — de modo que asignar
 * desde la cola también lo refleja en el portafolio — y guarda el modelo rico
 * (estado, prioridad, razón, historial) en su propio almacén.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "..", "..", "data");
const FILE = join(DATA_DIR, "queue-assignments.json");

/** Estado operativo de la asignación (no afecta la salud del cliente). */
export const AssignmentStatus = Object.freeze({
  UNASSIGNED: "Unassigned",
  ASSIGNED: "Assigned",
  ACCEPTED: "Accepted",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
});

// Dependencias inyectables (pruebas): propiedad (dataStore) + contexto de cola.
const deps = { setOwner, getOwner, clearOwner, getQueueEntry };
export function configureAssignment(overrides = {}) {
  Object.assign(deps, overrides);
}

function read() {
  if (!existsSync(FILE)) return {};
  try {
    const obj = JSON.parse(readFileSync(FILE, "utf-8"));
    return obj && typeof obj === "object" ? obj : {};
  } catch {
    return {};
  }
}

function write(map) {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(FILE, JSON.stringify(map, null, 2));
  return map;
}

const now = () => new Date().toISOString();

/** Snapshot histórico de una asignación previa (inmutable). */
function snapshot(prev) {
  return { executive: prev.executive, assignmentDate: prev.assignmentDate, assignmentStatus: prev.assignmentStatus, endedAt: now() };
}

/** Construye el registro de asignación, reutilizando el contexto de la cola. */
function buildRecord(customerId, executive, prev) {
  const entry = deps.getQueueEntry(customerId);
  const history = prev?.history ? [...prev.history] : [];
  // Regla 2: al reasignar, la asignación previa queda en el historial.
  if (prev?.executive && prev.executive !== executive) history.push(snapshot(prev));
  return {
    customerId,
    customerName: entry?.customerName ?? prev?.customerName ?? customerId,
    executive,
    assignmentDate: now(),
    assignmentStatus: AssignmentStatus.ASSIGNED,
    priority: entry?.priority ?? prev?.priority ?? null,
    priorityReason: entry?.recommendationSummary ?? prev?.priorityReason ?? null,
    history,
  };
}

/**
 * Asigna un cliente a un ejecutivo (Regla 1: una sola asignación activa).
 * También fija al propietario en el portafolio (mecanismo existente).
 */
export function assign(customerId, executive) {
  if (!executive) throw new Error("executive is required");
  const map = read();
  const rec = buildRecord(customerId, executive, map[customerId]);
  map[customerId] = rec;
  write(map);
  deps.setOwner(customerId, executive);
  // EPIC-07: evento de actividad de plataforma (observabilidad).
  registerActivity({
    category: ActivityCategory.WORK_QUEUE,
    event: "Customer assigned",
    description: `${rec.customerName} → ${executive}`,
    customerId,
    customerName: rec.customerName,
    status: ActivityStatus.SUCCESS,
    source: "work-queue",
  });
  return rec;
}

/** Reasigna a otro ejecutivo. Devuelve null si no hay asignación activa. */
export function reassign(customerId, executive) {
  const current = read()[customerId];
  if (!current || !current.executive) return null;
  return assign(customerId, executive);
}

/** Quita la asignación (queda Unassigned; el historial se conserva). */
export function removeAssignment(customerId) {
  const map = read();
  const prev = map[customerId];
  deps.clearOwner(customerId);
  if (!prev) return null;
  const history = prev.history ? [...prev.history] : [];
  if (prev.executive) history.push(snapshot(prev));
  map[customerId] = { ...prev, executive: null, assignmentStatus: AssignmentStatus.UNASSIGNED, history };
  write(map);
  return map[customerId];
}

export function getAssignment(customerId) {
  return read()[customerId] ?? null;
}

export function listAssignments() {
  return Object.values(read());
}

export function getAssignmentHistory(customerId) {
  return read()[customerId]?.history ?? [];
}

/** Limpia el almacén (solo para pruebas). */
export function __resetAssignments() {
  write({});
}
