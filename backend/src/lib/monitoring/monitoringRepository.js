import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

/**
 * Repositorio de Monitoring Programs (EPIC-02 · STORY-02).
 *
 * Capa de persistencia aislada (solo lectura/escritura, sin reglas de negocio).
 * MVP: almacenamiento en un único archivo JSON, con los programas en memoria
 * (Map). Sigue los patrones de `dataStore.js`. La interfaz se mantiene estable
 * para permitir migrar a una base de datos sin tocar las capas superiores.
 *
 * La validación de negocio vive en el modelo `MonitoringProgram`; la unicidad de
 * nombre se aplicará en la capa de servicio (story de API), no aquí.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "..", "..", "data");
const PROGRAMS_FILE = join(DATA_DIR, "monitoring-programs.json");

/** @type {Map<string, object>} id -> programa (forma plana / toJSON). */
const programs = new Map();

function persist() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(PROGRAMS_FILE, JSON.stringify([...programs.values()], null, 2));
}

/** Carga los programas desde disco a memoria. Seguro de llamar varias veces. */
export function loadPrograms() {
  programs.clear();
  if (existsSync(PROGRAMS_FILE)) {
    try {
      const arr = JSON.parse(readFileSync(PROGRAMS_FILE, "utf-8"));
      if (Array.isArray(arr)) {
        for (const p of arr) if (p && p.id) programs.set(p.id, p);
      }
    } catch { /* archivo corrupto: se ignora y se arranca vacío */ }
  }
  return programs.size;
}

/** Todos los programas (objetos planos). */
export function listPrograms() {
  return [...programs.values()];
}

/** Un programa por id, o null. */
export function getProgram(id) {
  return programs.get(id) ?? null;
}

/**
 * Crea o reemplaza un programa (upsert por id) y persiste.
 * Acepta una instancia de MonitoringProgram (usa toJSON) o un objeto plano.
 * @returns {object} el registro almacenado.
 */
export function saveProgram(program) {
  const record = program && typeof program.toJSON === "function" ? program.toJSON() : program;
  if (!record || !record.id) throw new Error("saveProgram requires a program with an id");
  programs.set(record.id, record);
  persist();
  return record;
}

/**
 * Elimina un programa por id y persiste.
 * @returns {boolean} true si existía.
 */
export function deleteProgram(id) {
  const existed = programs.delete(id);
  if (existed) persist();
  return existed;
}
