import { randomUUID } from "node:crypto";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { registerActivity, ActivityCategory, ActivityStatus } from "../activity/activityService.js";

/**
 * Recovery Validation Service (EPIC-06 · STORY-04).
 *
 * Documenta el RESULTADO operativo de un esfuerzo de recuperación y cierra el
 * proceso. Es solo documentación: NUNCA recalcula la Customer Health (que sigue
 * evaluándose exclusivamente por el Customer Health Engine). Append-only: cada
 * validación queda en el historial.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "..", "..", "data");
const FILE = join(DATA_DIR, "recovery-validations.json");

export const RecoveryOutcome = Object.freeze({
  SUCCESSFULLY_RECOVERED: "Successfully Recovered",
  PARTIALLY_RECOVERED: "Partially Recovered",
  MONITORING_REQUIRED: "Monitoring Required",
  ESCALATED: "Escalated",
  CLOSED_WITHOUT_RESOLUTION: "Closed Without Resolution",
});

const OUTCOMES = new Set(Object.values(RecoveryOutcome));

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

/** Historial de validaciones de un cliente, de la más reciente a la más antigua. */
export function listValidations(customerId) {
  return read()
    .filter((v) => v.customerId === customerId)
    .sort((a, b) => String(b.validationDate).localeCompare(String(a.validationDate)));
}

/** Última validación (resultado de recuperación vigente), o null. */
export function getValidation(customerId) {
  return listValidations(customerId)[0] ?? null;
}

/**
 * Registra una validación de recuperación (cierra el proceso operativo).
 * @throws {Error} si el outcome no es válido.
 */
export function createValidation(customerId, data = {}) {
  if (!OUTCOMES.has(data.outcome)) throw new Error("invalid outcome");
  const record = {
    id: randomUUID(),
    customerId,
    outcome: data.outcome,
    executiveSummary: String(data.executiveSummary ?? "").trim(),
    lessonsLearned: String(data.lessonsLearned ?? "").trim(),
    validatedBy: data.validatedBy ?? null,
    validationDate: new Date().toISOString(),
  };
  const list = read();
  list.push(record);
  write(list);
  // EPIC-07: evento de actividad de plataforma (observabilidad).
  registerActivity({
    category: ActivityCategory.RECOVERY,
    event: "Recovery validated",
    description: record.outcome,
    customerId,
    status: ActivityStatus.SUCCESS,
    source: "recovery",
  });
  return record;
}

/** Limpia el almacén (solo para pruebas). */
export function __resetValidations() {
  write([]);
}
