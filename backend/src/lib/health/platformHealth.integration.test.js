import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import * as api from "./platformHealthController.js";
import { configurePlatformHealth, __resetPlatformHealth } from "./platformHealthService.js";

/**
 * Platform Health — Operational Readiness (EPIC-08 · STORY-05).
 *
 * Validación end-to-end del módulo a través de la capa API (controller →
 * service): reproduce los cinco escenarios operativos de la story simulando el
 * estado de los componentes con sondas inyectadas, y verifica que las respuestas
 * que consume el dashboard (overall, components, component, summary) son
 * consistentes entre sí.
 */

function mockRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(c) { this.statusCode = c; return this; },
    json(p) { this.body = p; return this; },
  };
}
const overall = () => { const r = mockRes(); api.overall({}, r); return r.body; };
const components = () => { const r = mockRes(); api.components({}, r); return r.body; };
const component = (id) => { const r = mockRes(); api.component({ params: { componentId: id } }, r); return r; };
const summary = () => { const r = mockRes(); api.summary({}, r); return r.body; };
const statusOf = (id) => components().find((c) => c.id === id)?.status;

const healthy = () =>
  configurePlatformHealth({
    schedulerStatus: () => ({ running: true, activePrograms: 2 }),
    activeProvider: () => "openai",
    activeProviderInfo: () => ({ id: "openai", label: "OpenAI", model: "gpt-4o-mini" }),
    listAssignments: () => [],
    recoveryProbe: () => [],
    healthEngineReady: () => true,
    storageReady: () => true,
  });

beforeEach(() => { __resetPlatformHealth(); healthy(); });
after(() => __resetPlatformHealth());

test("Scenario 1: todos los componentes sanos → plataforma Healthy", () => {
  const o = overall();
  assert.equal(o.status, "Healthy");
  assert.equal(o.healthy, 7);
  assert.ok(components().every((c) => c.status === "Healthy"));
});

test("Scenario 2: scheduler no disponible → Offline y plataforma Offline", () => {
  configurePlatformHealth({ schedulerStatus: () => { throw new Error("down"); } });
  assert.equal(statusOf("scheduler"), "Offline");
  assert.equal(overall().status, "Offline");
});

test("Scenario 3: AI Provider no disponible → degradado pero plataforma sigue (Warning)", () => {
  configurePlatformHealth({ activeProviderInfo: () => null, activeProvider: () => null });
  assert.equal(statusOf("ai-provider"), "Offline");
  assert.equal(statusOf("ai-agent"), "Warning");
  assert.equal(overall().status, "Warning");
});

test("Scenario 4: Storage no disponible → Critical y el detalle trae el último check fallido", () => {
  configurePlatformHealth({ storageReady: () => false });
  assert.equal(statusOf("storage"), "Critical");
  assert.equal(overall().status, "Critical");
  const res = component("storage");
  assert.equal(res.statusCode, 200);
  assert.ok(res.body.lastFailedCheck && !res.body.lastSuccessfulCheck);
});

test("Scenario 5: refresh → summary y components consistentes tras un cambio de estado", () => {
  // Primer refresh: sano.
  assert.equal(summary().status, "Healthy");
  // Cambia el estado de la plataforma y se vuelve a consultar (refresh manual).
  configurePlatformHealth({ storageReady: () => false });
  const s = summary();
  assert.equal(s.status, "Critical");
  assert.equal(s.items.length, 7);
  // El detalle del componente coincide con lo que muestra el grid/summary.
  assert.equal(s.items.find((c) => c.id === "storage").status, statusOf("storage"));
  assert.equal(s.critical, components().filter((c) => c.status === "Critical").length);
});

test("conteos del overall cuadran con la lista de componentes", () => {
  configurePlatformHealth({ activeProviderInfo: () => null, activeProvider: () => null, storageReady: () => false });
  const o = overall();
  const list = components();
  assert.equal(o.components, list.length);
  assert.equal(o.healthy, list.filter((c) => c.status === "Healthy").length);
  assert.equal(o.warning, list.filter((c) => c.status === "Warning").length);
  assert.equal(o.critical, list.filter((c) => c.status === "Critical").length);
  assert.equal(o.offline, list.filter((c) => c.status === "Offline").length);
});
