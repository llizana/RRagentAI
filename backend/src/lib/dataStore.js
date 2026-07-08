/**
 * DataStore — repositorio central de BUBU.
 *
 * Patrón write-behind cache (100% sync en reads, async en writes a MongoDB):
 *   READS  → en-memory cache (sync, sin latencia)  — callers no cambian
 *   WRITES → cache primero (sync) + MongoDB async (fire-and-forget)
 *   STARTUP→ loadData() carga MongoDB → cache (async, una sola vez al boot)
 *
 * Contratos → MongoDB (colección `contracts`), igual que CHH y findings.
 * Políticas (Markdown) siguen en archivos: son config estática.
 * Asignaciones siguen en JSON: simple, sin concurrencia.
 */

import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, basename } from "node:path";
import {
  CustomerCHH,
  CustomerFindings,
  CustomerHealthRecord,
  CustomerHealthTimeline,
  Contract,
} from "../db/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR   = join(__dirname, "..", "..", "data");

const POLICY_DIR   = join(DATA_DIR, "policies");
const ASSIGN_FILE  = join(DATA_DIR, "assignments.json");

// ── In-memory cache (toda la lectura pasa por aquí) ──────────────────────────

const histories      = new Map(); // customer_id → CHH object
const contracts      = new Map(); // customer_id → markdown string
const assignments    = new Map(); // customer_id → owner
const findingsCache  = new Map(); // customer_id → findings object
const healthRecords  = new Map(); // customer_id → health record
const healthTimelines= new Map(); // customer_id → events[]
let   policies       = [];        // [{ name, content }]
const idNormMap      = new Map(); // id.toLowerCase() → canonical id (case fix)

// ── Helpers ───────────────────────────────────────────────────────────────────

function listMarkdown(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".md"));
}

/** Escribe en MongoDB sin bloquear al caller. Errores van a stderr. */
function mongoWrite(promise) {
  promise.catch((err) => console.error("[DB] write error:", err.message));
}

/** Devuelve el id canónico (case-insensitive). Cubre IDs en minúsculas generados por LLMs. */
function canonical(id) { return idNormMap.get(String(id ?? "").toLowerCase()) ?? id; }

// ── Startup ───────────────────────────────────────────────────────────────────

/**
 * Carga todos los datos en cache.
 * CHH, findings, health records, timelines y contratos → desde MongoDB.
 * Políticas → desde archivos Markdown (config estática).
 * Asignaciones → desde assignments.json.
 */
export async function loadData() {
  histories.clear();
  contracts.clear();
  assignments.clear();
  findingsCache.clear();
  healthRecords.clear();
  healthTimelines.clear();
  idNormMap.clear();
  policies = [];

  // Asignaciones — siguen en JSON
  if (existsSync(ASSIGN_FILE)) {
    try {
      const obj = JSON.parse(readFileSync(ASSIGN_FILE, "utf-8"));
      for (const [k, v] of Object.entries(obj)) assignments.set(k, v);
    } catch { /* corrupto: ignorar */ }
  }

  // CHH — fuente de verdad: MongoDB
  try {
    const docs = await CustomerCHH.find({}).lean();
    for (const doc of docs) {
      histories.set(doc.customer_id, doc);
      idNormMap.set(doc.customer_id.toLowerCase(), doc.customer_id);
    }
  } catch (err) {
    console.error("[DB] No se pudo cargar CHH:", err.message);
  }

  // Findings
  try {
    const docs = await CustomerFindings.find({}).lean();
    for (const doc of docs) findingsCache.set(doc.customer_id, doc);
  } catch (err) {
    console.error("[DB] No se pudo cargar findings:", err.message);
  }

  // Health records
  try {
    const docs = await CustomerHealthRecord.find({}).lean();
    for (const doc of docs) healthRecords.set(doc.customerId, doc);
  } catch (err) {
    console.error("[DB] No se pudo cargar health records:", err.message);
  }

  // Health timelines
  try {
    const docs = await CustomerHealthTimeline.find({}).lean();
    for (const doc of docs) healthTimelines.set(doc.customerId, doc.events ?? []);
  } catch (err) {
    console.error("[DB] No se pudo cargar health timelines:", err.message);
  }

  // Contratos — fuente de verdad: MongoDB
  try {
    const docs = await Contract.find({}).lean();
    for (const doc of docs) contracts.set(doc.customer_id, doc.content);
  } catch (err) {
    console.error("[DB] No se pudo cargar contratos:", err.message);
  }

  // Políticas Markdown — config estática
  policies = listMarkdown(POLICY_DIR).map((file) => ({
    name:    basename(file, ".md"),
    content: readFileSync(join(POLICY_DIR, file), "utf-8"),
  }));

  return { customers: histories.size, contracts: contracts.size, policies: policies.length };
}

// ── CHH ───────────────────────────────────────────────────────────────────────

export function listCustomers()  { return [...histories.keys()]; }
export function hasCustomer(id)  { return histories.has(canonical(id)); }
export function getHistory(id)   { return histories.get(canonical(id)) ?? null; }

/** Regenera contactos en todos los CHH desde la función generadora (llamar después de loadData). */
export function backfillContacts(generateContactsFn) {
  for (const [, chh] of histories) {
    chh.contacts = generateContactsFn(chh.customer_id, chh.customer_profile?.account_manager ?? "Account Manager");
  }
}

/**
 * Re-lee CHH + findings de MongoDB para un cliente específico y actualiza el cache.
 * Útil cuando un proceso externo (script, otra instancia) escribió a MongoDB
 * sin pasar por el write-behind cache de este proceso.
 */
export async function reloadCustomer(id) {
  const [chh, findings] = await Promise.all([
    CustomerCHH.findOne({ customer_id: id }).lean(),
    CustomerFindings.findOne({ customer_id: id }).lean(),
  ]);
  if (chh)     histories.set(id, chh);
  if (findings) findingsCache.set(id, findings);
  return { chh: !!chh, findings: !!findings };
}

export function addCustomer(id, history, contractMd) {
  histories.set(id, history);

  mongoWrite(
    CustomerCHH.findOneAndUpdate(
      { customer_id: id },
      { $set: { ...history, customer_id: id } },
      { upsert: true }
    )
  );

  if (contractMd) {
    contracts.set(id, contractMd);
    mongoWrite(
      Contract.findOneAndUpdate(
        { customer_id: id },
        { $set: { content: contractMd } },
        { upsert: true }
      )
    );
  }
  return id;
}

export function removeCustomer(id) {
  histories.delete(id);
  contracts.delete(id);
  assignments.delete(id);
  findingsCache.delete(id);
  healthRecords.delete(id);
  healthTimelines.delete(id);

  mongoWrite(CustomerCHH.deleteOne({ customer_id: id }));
  mongoWrite(CustomerFindings.deleteOne({ customer_id: id }));
  mongoWrite(CustomerHealthRecord.deleteOne({ customerId: id }));
  mongoWrite(CustomerHealthTimeline.deleteOne({ customerId: id }));
  mongoWrite(Contract.deleteOne({ customer_id: id }));
  return true;
}

// ── Contratos (MongoDB) y Políticas (Markdown, solo lectura) ─────────────────

export function getContract(id)    { return contracts.get(canonical(id)) ?? contracts.get(id) ?? null; }
export function getPolicies()      { return policies; }
export function getPoliciesText()  { return policies.map((p) => `### ${p.name}\n\n${p.content}`).join("\n\n"); }

// ── Asignaciones ──────────────────────────────────────────────────────────────

function persistAssignments() {
  writeFileSync(ASSIGN_FILE, JSON.stringify(Object.fromEntries(assignments), null, 2));
}

export function getAssignment(id)        { return assignments.get(canonical(id)) ?? assignments.get(id) ?? null; }
export function setAssignment(id, owner) { assignments.set(id, owner); persistAssignments(); return owner; }
export function clearAssignment(id)      { assignments.delete(id); persistAssignments(); }

// ── Findings ──────────────────────────────────────────────────────────────────

export function saveFindings(id, findings) {
  const record = { ...findings, generated_at: new Date().toISOString() };
  findingsCache.set(id, record);

  mongoWrite(
    CustomerFindings.findOneAndUpdate(
      { customer_id: id },
      { $set: { ...record, customer_id: id } },
      { upsert: true }
    )
  );
  return record;
}

export function getFindings(id) {
  return findingsCache.get(canonical(id)) ?? findingsCache.get(id) ?? null;
}

// ── Health Records ────────────────────────────────────────────────────────────

export function saveHealthRecord(id, record) {
  healthRecords.set(id, record);

  mongoWrite(
    CustomerHealthRecord.findOneAndUpdate(
      { customerId: id },
      { $set: { ...record, customerId: id } },
      { upsert: true }
    )
  );
  return record;
}

export function getHealthRecord(id) {
  return healthRecords.get(id) ?? null;
}

// ── Health Timeline ───────────────────────────────────────────────────────────

export function getHealthTimeline(id) {
  return healthTimelines.get(id) ?? [];
}

export function saveHealthTimeline(id, events) {
  healthTimelines.set(id, events);

  mongoWrite(
    CustomerHealthTimeline.findOneAndUpdate(
      { customerId: id },
      { $set: { customerId: id, events } },
      { upsert: true }
    )
  );
  return events;
}
