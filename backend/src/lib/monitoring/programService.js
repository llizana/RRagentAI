import { MonitoringProgram, MonitoringProgramValidationError } from "./MonitoringProgram.js";
import * as repository from "./monitoringRepository.js";

/**
 * Servicio de Monitoring Programs (EPIC-02 · STORY-03).
 *
 * Capa de servicio: orquesta el modelo de dominio (validación estructural) y el
 * repositorio (persistencia), y aplica las reglas de negocio que necesitan la
 * colección completa — en particular la unicidad de nombre, que no puede vivir
 * ni en el modelo aislado ni en el repositorio (persistencia pura).
 *
 * Sin lógica de ejecución/scheduler.
 */

const normalizeName = (name) => String(name ?? "").trim().toLowerCase();

/** ¿El nombre ya está en uso por otro programa (distinto de exceptId)? */
function isNameTaken(name, exceptId = null) {
  const target = normalizeName(name);
  return repository.listPrograms().some((p) => p.id !== exceptId && normalizeName(p.name) === target);
}

export function listPrograms() {
  return repository.listPrograms();
}

export function getProgram(id) {
  return repository.getProgram(id);
}

/**
 * Crea un programa: valida estructura (modelo) + unicidad de nombre (negocio) y
 * lo persiste.
 * @throws {MonitoringProgramValidationError} si es inválido o el nombre existe.
 */
export function createProgram(data = {}) {
  const program = MonitoringProgram.create(data); // valida o lanza
  if (isNameTaken(program.name)) {
    throw new MonitoringProgramValidationError(["name must be unique"]);
  }
  return repository.saveProgram(program);
}

/**
 * Actualiza un programa existente.
 * @returns {object|null} el programa actualizado, o null si no existe.
 * @throws {MonitoringProgramValidationError} si los cambios son inválidos o el
 *   nombre colisiona con otro programa.
 */
export function updateProgram(id, data = {}) {
  const existing = repository.getProgram(id);
  if (!existing) return null;
  const program = new MonitoringProgram(existing);
  program.update(data); // valida o lanza; protege id/createdAt
  if (isNameTaken(program.name, id)) {
    throw new MonitoringProgramValidationError(["name must be unique"]);
  }
  return repository.saveProgram(program);
}

/**
 * Elimina un programa.
 * @returns {boolean} true si existía.
 */
export function deleteProgram(id) {
  return repository.deleteProgram(id);
}
