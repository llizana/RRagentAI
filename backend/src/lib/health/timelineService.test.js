import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { saveHealthTimeline } from "../dataStore.js";
import {
  buildTimelineEvent,
  appendTimelineEvent,
  getTimeline,
  getLatestEvaluation,
  getPreviousEvaluation,
  EvaluationSource,
} from "./timelineService.js";

const ID = "test-timeline-xyz";
const record = (over = {}) => ({
  customerId: ID,
  evaluatedAt: "2026-01-01T00:00:00.000Z",
  healthScore: 80,
  status: "Stable",
  healthTrend: "stable",
  domainHealth: { Billing: "warning" },
  changes: [{ type: "no_significant_change" }],
  ...over,
});

beforeEach(() => saveHealthTimeline(ID, []));
after(() => saveHealthTimeline(ID, [])); // deja el archivo (gitignored) vacío

test("buildTimelineEvent maps a record into an immutable event", () => {
  const e = buildTimelineEvent(record(), EvaluationSource.MANUAL);
  assert.ok(e.eventId);
  assert.equal(e.customerId, ID);
  assert.equal(e.healthScore, 80);
  assert.equal(e.status, "Stable");
  assert.equal(e.healthTrend, "stable");
  assert.deepEqual(e.domainHealth, { Billing: "warning" });
  assert.equal(e.source, "manual");
});

test("every append adds exactly one event (append-only)", () => {
  appendTimelineEvent(ID, record({ healthScore: 80 }));
  appendTimelineEvent(ID, record({ healthScore: 60 }));
  appendTimelineEvent(ID, record({ healthScore: 70 }));
  assert.equal(getTimeline(ID).length, 3);
});

test("getTimeline returns events newest-first", () => {
  appendTimelineEvent(ID, record({ healthScore: 80 }));
  appendTimelineEvent(ID, record({ healthScore: 60 }));
  appendTimelineEvent(ID, record({ healthScore: 70 }));
  assert.deepEqual(getTimeline(ID).map((e) => e.healthScore), [70, 60, 80]);
});

test("existing events are never modified by later appends", () => {
  const first = appendTimelineEvent(ID, record({ healthScore: 80 }));
  const snapshot = JSON.stringify(first);
  appendTimelineEvent(ID, record({ healthScore: 60 }));
  const oldest = getTimeline(ID).at(-1); // el más antiguo
  assert.equal(oldest.eventId, first.eventId);
  assert.equal(JSON.stringify(oldest), snapshot, "immutable");
});

test("latest / previous evaluation helpers", () => {
  assert.equal(getLatestEvaluation(ID), null);
  assert.equal(getPreviousEvaluation(ID), null);
  appendTimelineEvent(ID, record({ healthScore: 80 }));
  appendTimelineEvent(ID, record({ healthScore: 60 }));
  assert.equal(getLatestEvaluation(ID).healthScore, 60);
  assert.equal(getPreviousEvaluation(ID).healthScore, 80);
});

test("empty timeline returns []", () => {
  assert.deepEqual(getTimeline(ID), []);
});
