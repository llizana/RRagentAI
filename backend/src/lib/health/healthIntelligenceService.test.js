import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { addCustomer, removeCustomer, saveHealthRecord } from "../dataStore.js";
import { getTimeline } from "./timelineService.js";
import { evaluateIntelligence, runHealthIntelligence } from "./healthIntelligenceService.js";

const DATA = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "data");
const ID = "zzz-pipeline-test-customer";

// History fabricada con un riesgo conocido (mora alta → score < 100) para poder
// probar ambas direcciones de tendencia de forma determinista.
const TEST_HISTORY = {
  customer_id: ID,
  customer_name: "Pipeline Test",
  domain_health: {
    consumption: { rollup_monthly: [{ consumed: 100, reliable: true, period: "2026-01" }, { consumed: 100, reliable: true, period: "2026-02" }] },
    billing: { invoices: [{ days_overdue: 45 }], disputes: [] },
    support: { tickets: [] },
    provisioning: { days_to_renewal: 400 },
  },
};

before(() => addCustomer(ID, TEST_HISTORY, null));

after(() => {
  removeCustomer(ID); // borra history/contract/findings (memoria + disco)
  for (const dir of ["customer-health-records", "customer-health-timeline"]) {
    rmSync(join(DATA, dir, `${ID}.json`), { force: true });
  }
  writeFileSync(join(DATA, "work-queue.json"), "[]"); // limpia la cola que generó el pipeline
});

test("Scenario 1: first evaluation creates record, timeline and findings", () => {
  const { record, findings } = evaluateIntelligence(ID, "manual");
  assert.equal(typeof record.healthScore, "number");
  assert.equal(record.previousHealthScore, null, "no previous on first eval");
  assert.equal(getTimeline(ID).length, 1, "timeline initialized");
  assert.ok(findings.root_cause && findings.recommendations, "findings generated");
  assert.ok(findings.executive_summary, "executive summary present");
  assert.ok(Array.isArray(findings.risk_summary), "risk summary present");
});

test("Scenario 2: re-evaluation loads previous, updates timeline (no duplicates)", () => {
  const before = getTimeline(ID).length;
  const { record } = evaluateIntelligence(ID, "scheduler");
  assert.equal(record.previousHealthScore, getTimeline(ID)[1].healthScore, "previous loaded");
  assert.equal(getTimeline(ID).length, before + 1, "exactly one new event");
});

test("Scenario 4: deteriorating trend when prior health was better", () => {
  const cur = evaluateIntelligence(ID, "manual").record;
  saveHealthRecord(ID, { ...cur, healthScore: Math.min(100, cur.healthScore + 20) }); // simula salud previa mejor
  const next = evaluateIntelligence(ID, "manual").record;
  assert.equal(next.previousHealthScore, Math.min(100, cur.healthScore + 20));
  assert.equal(next.healthTrend, "deteriorating");
});

test("Scenario 3: improving trend when prior health was worse", () => {
  const cur = evaluateIntelligence(ID, "manual").record;
  saveHealthRecord(ID, { ...cur, healthScore: Math.max(0, cur.healthScore - 20) }); // simula salud previa peor
  const next = evaluateIntelligence(ID, "manual").record;
  assert.equal(next.healthTrend, "improving");
});

test("Scenario 5: AI provider unavailable → eval+timeline persist, heuristic findings, no throw", async () => {
  const before = getTimeline(ID).length;
  const failingAnalyze = async () => { throw new Error("provider down"); };
  const { record, findings } = await runHealthIntelligence(ID, { analyze: failingAnalyze });
  assert.ok(record, "evaluation completed");
  assert.equal(getTimeline(ID).length, before + 1, "timeline updated");
  assert.equal(findings.heuristic_only, true, "graceful fallback to heuristic findings");
});

test("runHealthIntelligence uses AI findings when the provider succeeds", async () => {
  const aiFindings = { root_cause: { explanation: "ai" }, recommendations: {}, from_ai: true };
  const okAnalyze = async () => aiFindings;
  const { findings } = await runHealthIntelligence(ID, { analyze: okAnalyze });
  assert.equal(findings.from_ai, true);
});
