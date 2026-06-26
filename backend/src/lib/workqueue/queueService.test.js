import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  configureQueue,
  buildQueueEntry,
  generateQueue,
  getQueue,
  getQueueEntry,
  QueueStatus,
  __writeQueue,
} from "./queueService.js";

const record = (over = {}) => ({
  customerId: "x",
  customerName: "X Corp",
  status: "Critical",
  priority: "High",
  healthTrend: "deteriorating",
  evaluatedAt: "2026-01-01T00:00:00.000Z",
  ...over,
});

// Intelligence simulada (inyectada). Por defecto, dataStore vacío.
let records;
let findings;
beforeEach(() => {
  __writeQueue([]);
  records = {};
  findings = {};
  configureQueue({
    listCustomers: () => Object.keys(records),
    getHealthRecord: (id) => records[id] ?? null,
    getFindings: (id) => findings[id] ?? null,
  });
});
after(() => __writeQueue([]));

test("buildQueueEntry maps a record + preserves previous queue status", () => {
  const e = buildQueueEntry("c1", record({ customerName: "Acme" }), { executive_summary: "do x" }, { queueStatus: QueueStatus.ASSIGNED });
  assert.equal(e.customerId, "c1");
  assert.equal(e.customerName, "Acme");
  assert.equal(e.healthStatus, "Critical");
  assert.equal(e.healthTrend, "deteriorating");
  assert.equal(e.riskLevel, "High");
  assert.equal(e.recommendationSummary, "do x");
  assert.equal(e.queueStatus, QueueStatus.ASSIGNED, "preserved");
});

test("buildQueueEntry defaults new entries to New", () => {
  assert.equal(buildQueueEntry("c1", record(), null, undefined).queueStatus, QueueStatus.NEW);
});

test("only customers needing attention are queued (eligibility)", () => {
  records = {
    a: record({ status: "Critical", healthTrend: "stable" }),         // eligible (not Stable)
    b: record({ status: "Stable", healthTrend: "stable" }),           // NOT eligible
    c: record({ status: "Stable", healthTrend: "deteriorating" }),    // eligible (deteriorating)
    d: null,                                                          // no intelligence → NOT eligible
  };
  const q = generateQueue();
  assert.deepEqual(q.map((e) => e.customerId).sort(), ["a", "c"]);
});

test("queue persists and is retrievable; no duplicate customers", () => {
  records = { a: record(), b: record({ customerId: "b" }) };
  generateQueue();
  const q = getQueue();
  assert.equal(q.length, 2);
  assert.equal(new Set(q.map((e) => e.customerId)).size, 2, "no duplicates");
  assert.ok(getQueueEntry("a"));
});

test("refresh preserves operational status of existing entries", () => {
  records = { a: record() };
  generateQueue();                                  // a -> New
  __writeQueue([{ ...getQueueEntry("a"), queueStatus: QueueStatus.IN_PROGRESS }]); // simula trabajo en curso
  const q = generateQueue();                         // a sigue elegible
  assert.equal(q.find((e) => e.customerId === "a").queueStatus, QueueStatus.IN_PROGRESS);
});

test("recovered customers disappear; newly deteriorated appear", () => {
  records = { a: record(), b: record({ customerId: "b" }) };
  generateQueue();
  assert.equal(getQueue().length, 2);
  // a se recupera (estable), aparece c deteriorado
  records = { a: record({ status: "Stable", healthTrend: "stable" }), b: record({ customerId: "b" }), c: record({ customerId: "c" }) };
  const q = generateQueue();
  assert.deepEqual(q.map((e) => e.customerId).sort(), ["b", "c"]);
});

test("recommendationSummary falls back through findings fields", () => {
  records = { a: record() };
  findings = { a: { summary: "fallback summary" } };
  generateQueue();
  assert.equal(getQueueEntry("a").recommendationSummary, "fallback summary");
});

test("queue is generated with priority and sorted (Critical first)", () => {
  records = {
    warn: record({ customerId: "warn", status: "Warning", healthTrend: "stable" }),
    critNear: record({ customerId: "critNear", status: "Critical" }),  // renovación cercana → Critical
    critFar: record({ customerId: "critFar", status: "Critical" }),    // renovación lejana → High
  };
  const histories = {
    critNear: { domain_health: { provisioning: { days_to_renewal: 15 } } },
    critFar: { domain_health: { provisioning: { days_to_renewal: 200 } } },
    warn: {},
  };
  configureQueue({ getHistory: (id) => histories[id] ?? null });
  const q = generateQueue();
  assert.deepEqual(q.map((e) => e.customerId), ["critNear", "critFar", "warn"]);
  assert.deepEqual(q.map((e) => e.priority), ["Critical", "High", "Medium"]);
  assert.ok(q.every((e) => typeof e.priorityScore === "number"));
});
