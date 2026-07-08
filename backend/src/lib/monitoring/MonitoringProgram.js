import { randomUUID } from "node:crypto";

/**
 * Modelo de dominio: Monitoring Program (EPIC-02 · STORY-01).
 *
 * Un Monitoring Program define QUIÉN debe ser evaluado por BUBU (poblaciones de
 * clientes), nunca CÓMO se calcula el Customer Health. Es un objeto de
 * configuración: no contiene lógica de ejecución ni del scheduler.
 *
 * La validación de negocio vive aquí, en el modelo de dominio. La persistencia,
 * la API y la UI se implementan en stories posteriores y consumen este modelo
 * sin modificar sus responsabilidades de negocio.
 */

/** Estados soportados. Solo los Active pueden ser ejecutados por el Scheduler. */
export const ProgramStatus = Object.freeze({
  DRAFT: "draft",
  ACTIVE: "active",
  INACTIVE: "inactive",
  ARCHIVED: "archived",
});

/** Frecuencias de evaluación admitidas. */
export const EvaluationFrequency = Object.freeze({
  HOURLY: "hourly",
  DAILY: "daily",
  WEEKLY: "weekly",
  MONTHLY: "monthly",
});

/** Prioridad del programa. */
export const Priority = Object.freeze({
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
});

/**
 * Claves de criterio de selección reconocidas. Es informativa (para UI/API
 * futuras): la validación solo exige al menos un criterio, no restringe el
 * conjunto, de modo que se puedan añadir criterios nuevos sin tocar el modelo.
 */
export const SELECTION_CRITERIA_KEYS = Object.freeze([
  "customerSegment",
  "customerType",
  "annualRevenue",
  "contractRenewalWindowDays",
  "billingStatus",
  "paymentStatus",
  "consumptionTrend",
  "supportRisk",
  "customRules",
]);

const isValues = (obj, value) => Object.values(obj).includes(value);
const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

/** ¿El valor de un criterio cuenta como "presente"? (no vacío). */
function hasCriterionValue(value) {
  if (value == null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return true; // números, booleanos, etc.
}

/** Cuenta los criterios de selección con valor presente. */
function countCriteria(selectionCriteria) {
  if (!selectionCriteria || typeof selectionCriteria !== "object") return 0;
  return Object.values(selectionCriteria).filter(hasCriterionValue).length;
}

/** Error de validación de dominio: agrega la lista de problemas en `errors`. */
export class MonitoringProgramValidationError extends Error {
  constructor(errors) {
    super(`Invalid Monitoring Program: ${errors.join("; ")}`);
    this.name = "MonitoringProgramValidationError";
    this.errors = errors;
  }
}

export class MonitoringProgram {
  /**
   * @param {object} data  campos del programa (parciales: se aplican defaults).
   */
  constructor(data = {}) {
    const now = new Date().toISOString();
    this.id = data.id || randomUUID();
    this.name = typeof data.name === "string" ? data.name.trim() : data.name;
    this.description = typeof data.description === "string" ? data.description.trim() : (data.description ?? "");
    this.status = data.status ?? ProgramStatus.DRAFT;
    this.priority = data.priority ?? Priority.MEDIUM;
    this.evaluationFrequency = data.evaluationFrequency;
    this.selectionCriteria = data.selectionCriteria ?? {};
    this.createdAt = data.createdAt ?? now;
    this.updatedAt = data.updatedAt ?? now;
  }

  /**
   * Valida las reglas de negocio del programa.
   * Nota: la unicidad de nombre se valida en la capa de persistencia (necesita
   * la colección completa), no en el modelo aislado.
   * @returns {string[]} lista de errores (vacía = válido).
   */
  validate() {
    const errors = [];
    if (!isNonEmptyString(this.name)) errors.push("name is required");
    if (!this.evaluationFrequency) {
      errors.push("evaluationFrequency is required");
    } else if (!isValues(EvaluationFrequency, this.evaluationFrequency)) {
      errors.push(`evaluationFrequency must be one of: ${Object.values(EvaluationFrequency).join(", ")}`);
    }
    if (countCriteria(this.selectionCriteria) < 1) {
      errors.push("at least one selection criterion is required");
    }
    if (!isValues(ProgramStatus, this.status)) {
      errors.push(`status must be one of: ${Object.values(ProgramStatus).join(", ")}`);
    }
    if (!isValues(Priority, this.priority)) {
      errors.push(`priority must be one of: ${Object.values(Priority).join(", ")}`);
    }
    return errors;
  }

  /** ¿El programa es válido? */
  isValid() {
    return this.validate().length === 0;
  }

  /**
   * Aplica cambios, actualiza `updatedAt` y revalida.
   * No permite cambiar id/createdAt.
   * @param {object} patch
   * @returns {MonitoringProgram} this
   */
  update(patch = {}) {
    const { id, createdAt, ...rest } = patch;
    if (rest.name !== undefined) this.name = typeof rest.name === "string" ? rest.name.trim() : rest.name;
    if (rest.description !== undefined) this.description = typeof rest.description === "string" ? rest.description.trim() : rest.description;
    if (rest.status !== undefined) this.status = rest.status;
    if (rest.priority !== undefined) this.priority = rest.priority;
    if (rest.evaluationFrequency !== undefined) this.evaluationFrequency = rest.evaluationFrequency;
    if (rest.selectionCriteria !== undefined) this.selectionCriteria = rest.selectionCriteria;
    this.updatedAt = new Date().toISOString();
    const errors = this.validate();
    if (errors.length > 0) throw new MonitoringProgramValidationError(errors);
    return this;
  }

  /** Representación plana para persistencia/serialización. */
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      status: this.status,
      priority: this.priority,
      evaluationFrequency: this.evaluationFrequency,
      selectionCriteria: this.selectionCriteria,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  /**
   * Construye un programa validado. Lanza si la configuración es inválida.
   * @param {object} data
   * @returns {MonitoringProgram}
   */
  static create(data = {}) {
    const program = new MonitoringProgram(data);
    const errors = program.validate();
    if (errors.length > 0) throw new MonitoringProgramValidationError(errors);
    return program;
  }
}
