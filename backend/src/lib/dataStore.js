import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, basename } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "..", "data");

const HISTORY_DIR = join(DATA_DIR, "customer-health-history");
const CONTRACT_DIR = join(DATA_DIR, "contracts");
const POLICY_DIR = join(DATA_DIR, "policies");
const FINDINGS_DIR = join(DATA_DIR, "findings");
const HEALTH_RECORD_DIR = join(DATA_DIR, "customer-health-records");
const HEALTH_TIMELINE_DIR = join(DATA_DIR, "customer-health-timeline");
const ASSIGN_FILE = join(DATA_DIR, "assignments.json");

/** @type {Map<string, object>} keyed by customer id (e.g. "abc-manufacturing") */
const histories = new Map();
/** @type {Map<string, string>} contract markdown keyed by customer id */
const contracts = new Map();
/** @type {Map<string, string>} customer id -> owner (usuario que lo tomó). El
 *  historial nunca se borra; "soltar" solo limpia la asignación. */
const assignments = new Map();
/** @type {Array<{ name: string, content: string }>} */
let policies = [];

function listMarkdown(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".md"));
}

/** Load all data from disk into memory. Safe to call multiple times. */
export function loadData() {
  histories.clear();
  contracts.clear();
  policies = [];
  assignments.clear();
  if (existsSync(ASSIGN_FILE)) {
    try {
      const obj = JSON.parse(readFileSync(ASSIGN_FILE, "utf-8"));
      for (const [k, v] of Object.entries(obj)) assignments.set(k, v);
    } catch { /* archivo corrupto: se ignora */ }
  }

  if (existsSync(HISTORY_DIR)) {
    for (const file of readdirSync(HISTORY_DIR).filter((f) => f.endsWith(".json"))) {
      const id = basename(file, ".json");
      histories.set(id, JSON.parse(readFileSync(join(HISTORY_DIR, file), "utf-8")));
    }
  }

  for (const file of listMarkdown(CONTRACT_DIR)) {
    contracts.set(basename(file, ".md"), readFileSync(join(CONTRACT_DIR, file), "utf-8"));
  }

  policies = listMarkdown(POLICY_DIR).map((file) => ({
    name: basename(file, ".md"),
    content: readFileSync(join(POLICY_DIR, file), "utf-8"),
  }));

  return { customers: histories.size, contracts: contracts.size, policies: policies.length };
}

export function listCustomers() {
  return [...histories.keys()];
}

export function hasCustomer(id) {
  return histories.has(id);
}

/** Elimina un cliente: de memoria y de disco (history, contrato y findings).
 *  Uso administrativo; la UI NO borra historiales (solo suelta asignaciones). */
export function removeCustomer(id) {
  histories.delete(id);
  contracts.delete(id);
  assignments.delete(id);
  for (const f of [join(HISTORY_DIR, `${id}.json`), join(CONTRACT_DIR, `${id}.md`), join(FINDINGS_DIR, `${id}.json`)]) {
    if (existsSync(f)) rmSync(f);
  }
  return true;
}

/* ---- Asignación de clientes a portafolios (multi-usuario) ---- */
function persistAssignments() {
  writeFileSync(ASSIGN_FILE, JSON.stringify(Object.fromEntries(assignments), null, 2));
}
export function getAssignment(id) {
  return assignments.get(id) ?? null;
}
export function setAssignment(id, owner) {
  assignments.set(id, owner);
  persistAssignments();
  return owner;
}
export function clearAssignment(id) {
  assignments.delete(id);
  persistAssignments();
}

/** Añade (o reemplaza) un cliente: lo persiste en disco y lo carga en memoria. */
export function addCustomer(id, history, contractMd) {
  histories.set(id, history);
  if (!existsSync(HISTORY_DIR)) mkdirSync(HISTORY_DIR, { recursive: true });
  writeFileSync(join(HISTORY_DIR, `${id}.json`), JSON.stringify(history, null, 2));
  if (contractMd) {
    contracts.set(id, contractMd);
    if (!existsSync(CONTRACT_DIR)) mkdirSync(CONTRACT_DIR, { recursive: true });
    writeFileSync(join(CONTRACT_DIR, `${id}.md`), contractMd);
  }
  return id;
}

export function getHistory(id) {
  return histories.get(id) ?? null;
}

export function getContract(id) {
  return contracts.get(id) ?? null;
}

export function getPolicies() {
  return policies;
}

/** Combined policy text, useful for prompt context. */
export function getPoliciesText() {
  return policies.map((p) => `### ${p.name}\n\n${p.content}`).join("\n\n");
}

export function saveFindings(id, findings) {
  if (!existsSync(FINDINGS_DIR)) mkdirSync(FINDINGS_DIR, { recursive: true });
  const record = { ...findings, generated_at: new Date().toISOString() };
  writeFileSync(join(FINDINGS_DIR, `${id}.json`), JSON.stringify(record, null, 2));
  return record;
}

export function getFindings(id) {
  const file = join(FINDINGS_DIR, `${id}.json`);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, "utf-8"));
}

/** Persiste el Customer Health Record más reciente de un cliente (EPIC-04). */
export function saveHealthRecord(id, record) {
  if (!existsSync(HEALTH_RECORD_DIR)) mkdirSync(HEALTH_RECORD_DIR, { recursive: true });
  writeFileSync(join(HEALTH_RECORD_DIR, `${id}.json`), JSON.stringify(record, null, 2));
  return record;
}

/** Lee el Customer Health Record más reciente de un cliente, o null. */
export function getHealthRecord(id) {
  const file = join(HEALTH_RECORD_DIR, `${id}.json`);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, "utf-8"));
}

/** Lee la línea de tiempo de salud de un cliente (orden de inserción), o []. */
export function getHealthTimeline(id) {
  const file = join(HEALTH_TIMELINE_DIR, `${id}.json`);
  if (!existsSync(file)) return [];
  try {
    const arr = JSON.parse(readFileSync(file, "utf-8"));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

/** Persiste la línea de tiempo de salud de un cliente (EPIC-04 · STORY-03). */
export function saveHealthTimeline(id, events) {
  if (!existsSync(HEALTH_TIMELINE_DIR)) mkdirSync(HEALTH_TIMELINE_DIR, { recursive: true });
  writeFileSync(join(HEALTH_TIMELINE_DIR, `${id}.json`), JSON.stringify(events, null, 2));
  return events;
}
