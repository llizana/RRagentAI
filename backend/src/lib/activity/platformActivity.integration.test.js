import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

// Archivo de datos aislado por proceso de test (evita carreras con otras suites).
process.env.PLATFORM_ACTIVITY_FILE = join(tmpdir(), `platform-activity.it.${randomUUID()}.json`);

import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  registerActivity,
  listActivities,
  recentActivities,
  activitySummary,
  ActivityCategory,
  ActivityStatus,
  __resetActivity,
} from "./activityService.js";

/**
 * Platform Activity — Operational Readiness (EPIC-07 · STORY-05).
 *
 * Validación end-to-end del módulo: reproduce los cinco escenarios operativos
 * de la story emitiendo eventos con la MISMA forma (categoría/estado/source) que
 * los componentes reales (scheduler, health-engine, work-queue, recovery) y
 * verifica que las tres superficies de lectura que consume el frontend —
 * Feed (listActivities), Timeline/Widget (recentActivities) y Dashboard
 * (activitySummary)— reflejan la actividad de forma consistente.
 */

beforeEach(() => __resetActivity());
after(() => __resetActivity());

// Emisiones equivalentes a las de cada componente de plataforma.
const scenarios = {
  scheduler: () => registerActivity({ category: ActivityCategory.SCHEDULER, event: "Monitoring Program executed: Daily", description: "12 evaluated · 3 updated", status: ActivityStatus.SUCCESS, source: "scheduler" }),
  health: () => registerActivity({ category: ActivityCategory.CUSTOMER_HEALTH, event: "Customer Health evaluated", description: "Acme: At Risk (score 42)", status: ActivityStatus.SUCCESS, source: "health-engine", customerId: "c1", customerName: "Acme" }),
  workQueue: () => registerActivity({ category: ActivityCategory.WORK_QUEUE, event: "Customer assigned", description: "Acme → ana", status: ActivityStatus.SUCCESS, source: "work-queue", customerId: "c1", customerName: "Acme" }),
  recovery: () => registerActivity({ category: ActivityCategory.RECOVERY, event: "Recovery validated", description: "Renewed", status: ActivityStatus.SUCCESS, source: "recovery", customerId: "c1" }),
  schedulerError: () => registerActivity({ category: ActivityCategory.SCHEDULER, event: "Monitoring Program executed: Hourly", description: "Failed: timeout", status: ActivityStatus.FAILED, source: "scheduler" }),
};

test("end-to-end: los 5 escenarios operativos llegan a Feed, Timeline y Dashboard", () => {
  scenarios.scheduler();      // Scenario 1
  scenarios.health();         // Scenario 2
  scenarios.workQueue();      // Scenario 3
  scenarios.recovery();       // Scenario 4
  scenarios.schedulerError(); // Scenario 5 (platform error)

  // Feed: ordenado cronológicamente inverso, sin duplicados.
  const feed = listActivities({ pageSize: 200 });
  assert.equal(feed.total, 5, "los 5 eventos están en el feed");
  assert.equal(feed.items[0].event, "Monitoring Program executed: Hourly", "más reciente primero");
  assert.equal(new Set(feed.items.map((a) => a.id)).size, 5, "sin eventos duplicados");

  // Timeline / Recent Activity widget.
  const recent = recentActivities(50);
  assert.equal(recent.length, 5);
  assert.equal(recent[0].status, ActivityStatus.FAILED);

  // Dashboard.
  const s = activitySummary();
  assert.equal(s.today, 5, "Activities Today");
  assert.equal(s.failed, 1, "Failed Activities");
  assert.equal(s.activeComponents, 4, "scheduler + health-engine + work-queue + recovery");
  assert.equal(s.byCategory[ActivityCategory.SCHEDULER], 2, "Activity by Category agrupa correctamente");
  assert.equal(s.byCategory[ActivityCategory.CUSTOMER_HEALTH], 1);
  assert.ok(s.lastScheduler && s.lastScheduler.status === ActivityStatus.FAILED, "Last Scheduler Execution = la fallida");
  assert.equal(s.recentFailures.length, 1, "Recent Failures muestra el error de plataforma");
  assert.equal(s.recentFailures[0].source, "scheduler");
});

test("Scenario 2: la evaluación de salud enlaza el cliente y es filtrable", () => {
  scenarios.health();
  const byCustomer = listActivities({ customerId: "c1" });
  assert.equal(byCustomer.total, 1);
  assert.equal(byCustomer.items[0].customerName, "Acme");
  assert.equal(listActivities({ category: ActivityCategory.CUSTOMER_HEALTH }).total, 1, "filtro por categoría");
});

test("sin fallos, Recent Failures queda vacío", () => {
  scenarios.scheduler();
  scenarios.health();
  const s = activitySummary();
  assert.equal(s.failed, 0);
  assert.equal(s.recentFailures.length, 0, "Dashboard muestra 'No failures detected'");
});
