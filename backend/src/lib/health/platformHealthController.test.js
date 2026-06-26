import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import * as controller from "./platformHealthController.js";
import { configurePlatformHealth, __resetPlatformHealth } from "./platformHealthService.js";

// res falso: captura status y payload JSON.
function mockRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

beforeEach(() => {
  __resetPlatformHealth();
  configurePlatformHealth({
    schedulerStatus: () => ({ running: true, activePrograms: 1 }),
    activeProvider: () => "openai",
    activeProviderInfo: () => ({ id: "openai", label: "OpenAI", model: "gpt-4o-mini" }),
    listAssignments: () => [],
    recoveryProbe: () => [],
    healthEngineReady: () => true,
    storageReady: () => true,
  });
});
after(() => __resetPlatformHealth());

test("GET /platform-health → estado global con conteos", () => {
  const res = mockRes();
  controller.overall({}, res);
  assert.equal(res.body.status, "Healthy");
  assert.equal(res.body.components, 7);
  assert.equal(res.body.healthy, 7);
});

test("GET /platform-health/components → lista los 7 componentes", () => {
  const res = mockRes();
  controller.components({}, res);
  assert.equal(res.body.length, 7);
  assert.ok(res.body.every((c) => c.status && c.component));
});

test("GET /platform-health/components/:id → detalle del componente", () => {
  const res = mockRes();
  controller.component({ params: { componentId: "scheduler" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.component, "Monitoring Scheduler");
});

test("GET /platform-health/components/:id desconocido → 404", () => {
  const res = mockRes();
  controller.component({ params: { componentId: "ghost" } }, res);
  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Component not found");
});

test("GET /platform-health/summary → conteos + items", () => {
  const res = mockRes();
  controller.summary({}, res);
  assert.equal(res.body.items.length, 7);
  assert.equal(res.body.status, "Healthy");
});
