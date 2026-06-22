import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, basename } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "..", "data");

const HISTORY_DIR = join(DATA_DIR, "customer-health-history");
const CONTRACT_DIR = join(DATA_DIR, "contracts");
const POLICY_DIR = join(DATA_DIR, "policies");
const FINDINGS_DIR = join(DATA_DIR, "findings");

/** @type {Map<string, object>} keyed by customer id (e.g. "abc-manufacturing") */
const histories = new Map();
/** @type {Map<string, string>} contract markdown keyed by customer id */
const contracts = new Map();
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
