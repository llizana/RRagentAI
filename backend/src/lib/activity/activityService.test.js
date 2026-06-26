import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

// Archivo de datos aislado por proceso de test (evita carreras con otras suites).
process.env.PLATFORM_ACTIVITY_FILE = join(tmpdir(), `platform-activity.unit.${randomUUID()}.json`);

import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  registerActivity,
  listActivities,
  getActivity,
  recentActivities,
  activitySummary,
  ActivityCategory,
  ActivityStatus,
  __resetActivity,
} from "./activityService.js";

beforeEach(() => __resetActivity());
after(() => __resetActivity());

const reg = (over = {}) => registerActivity({ category: ActivityCategory.SCHEDULER, event: "evt", description: "d", status: ActivityStatus.SUCCESS, source: "scheduler", ...over });

test("registerActivity stores an event with id + timestamp", () => {
  const a = reg({ event: "Program executed" });
  assert.ok(a.id && a.timestamp);
  assert.equal(a.category, ActivityCategory.SCHEDULER);
  assert.equal(getActivity(a.id).event, "Program executed");
});

test("listActivities returns newest-first with total", () => {
  reg({ event: "first" });
  reg({ event: "second" });
  const { items, total } = listActivities();
  assert.equal(total, 2);
  assert.equal(items[0].event, "second");
});

test("listActivities filters by category, status and customer", () => {
  reg({ category: ActivityCategory.SCHEDULER, status: ActivityStatus.SUCCESS });
  reg({ category: ActivityCategory.CUSTOMER_HEALTH, status: ActivityStatus.SUCCESS, customerId: "c1", customerName: "Acme" });
  reg({ category: ActivityCategory.SCHEDULER, status: ActivityStatus.FAILED });
  assert.equal(listActivities({ category: ActivityCategory.SCHEDULER }).total, 2);
  assert.equal(listActivities({ status: ActivityStatus.FAILED }).total, 1);
  assert.equal(listActivities({ customerId: "c1" }).total, 1);
});

test("listActivities searches by event/description/customer", () => {
  reg({ event: "Customer evaluated", customerName: "Acme Corp" });
  reg({ event: "Program executed" });
  assert.equal(listActivities({ q: "acme" }).total, 1);
  assert.equal(listActivities({ q: "executed" }).total, 1);
});

test("listActivities paginates", () => {
  for (let i = 0; i < 25; i++) reg({ event: `e${i}` });
  const p1 = listActivities({ page: 1, pageSize: 10 });
  assert.equal(p1.items.length, 10);
  assert.equal(p1.total, 25);
  assert.equal(listActivities({ page: 3, pageSize: 10 }).items.length, 5);
});

test("recentActivities returns the latest N newest-first", () => {
  for (let i = 0; i < 5; i++) reg({ event: `e${i}` });
  const r = recentActivities(3);
  assert.equal(r.length, 3);
  assert.equal(r[0].event, "e4");
});

test("activitySummary aggregates totals, failures, components and categories", () => {
  reg({ category: ActivityCategory.SCHEDULER, status: ActivityStatus.SUCCESS, source: "scheduler" });
  reg({ category: ActivityCategory.CUSTOMER_HEALTH, status: ActivityStatus.SUCCESS, source: "health-engine" });
  reg({ category: ActivityCategory.SCHEDULER, status: ActivityStatus.FAILED, source: "scheduler", event: "boom" });
  const s = activitySummary();
  assert.equal(s.total, 3);
  assert.equal(s.today, 3);
  assert.equal(s.failed, 1);
  assert.equal(s.activeComponents, 2, "scheduler + health-engine");
  assert.equal(s.byCategory[ActivityCategory.SCHEDULER], 2);
  assert.ok(s.lastScheduler, "last scheduler present");
  assert.equal(s.recentFailures.length, 1);
});
