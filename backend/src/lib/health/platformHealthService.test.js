import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  evaluateComponent,
  listComponentHealth,
  getPlatformHealth,
  getHealthSummary,
  configurePlatformHealth,
  __resetPlatformHealth,
  HealthStatus,
} from "./platformHealthService.js";

// Baseline: todas las sondas en verde. Cada test degrada lo que necesita.
const allHealthy = () =>
  configurePlatformHealth({
    schedulerStatus: () => ({ running: true, activePrograms: 2 }),
    activeProvider: () => "openai",
    activeProviderInfo: () => ({ id: "openai", label: "OpenAI", model: "gpt-4o-mini" }),
    listAssignments: () => [],
    recoveryProbe: () => [],
    healthEngineReady: () => true,
    storageReady: () => true,
  });

beforeEach(() => {
  __resetPlatformHealth();
  allHealthy();
});
after(() => __resetPlatformHealth());

test("listComponentHealth evalúa los 7 componentes del MVP", () => {
  const all = listComponentHealth();
  assert.equal(all.length, 7);
  assert.deepEqual(
    all.map((c) => c.id).sort(),
    ["ai-agent", "ai-provider", "health-engine", "recovery", "scheduler", "storage", "work-queue"]
  );
});

test("Scenario 1: todo sano → plataforma Healthy", () => {
  const p = getPlatformHealth();
  assert.equal(p.status, HealthStatus.HEALTHY);
  assert.equal(p.components, 7);
  assert.equal(p.healthy, 7);
  assert.equal(p.warning + p.critical + p.offline, 0);
});

test("Scenario 2: scheduler caído (required) → componente Offline y plataforma Offline", () => {
  configurePlatformHealth({ schedulerStatus: () => { throw new Error("down"); } });
  assert.equal(evaluateComponent("scheduler").status, HealthStatus.OFFLINE);
  assert.equal(getPlatformHealth().status, HealthStatus.OFFLINE);
});

test("scheduler detenido (no caído) → Warning, no Offline", () => {
  configurePlatformHealth({ schedulerStatus: () => ({ running: false }) });
  assert.equal(evaluateComponent("scheduler").status, HealthStatus.WARNING);
  assert.equal(getPlatformHealth().status, HealthStatus.WARNING);
});

test("Scenario 3: AI Provider sin configurar (opcional) → Offline pero plataforma solo Warning", () => {
  configurePlatformHealth({ activeProviderInfo: () => null, activeProvider: () => null });
  assert.equal(evaluateComponent("ai-provider").status, HealthStatus.OFFLINE);
  assert.equal(evaluateComponent("ai-agent").status, HealthStatus.WARNING);
  assert.equal(getPlatformHealth().status, HealthStatus.WARNING, "una dependencia opcional caída no tumba la plataforma");
});

test("Scenario 4: storage inaccesible (required) → Critical y plataforma Critical", () => {
  configurePlatformHealth({ storageReady: () => false });
  const c = evaluateComponent("storage");
  assert.equal(c.status, HealthStatus.CRITICAL);
  assert.ok(c.lastFailedCheck && !c.lastSuccessfulCheck, "registra último check fallido");
  assert.equal(getPlatformHealth().status, HealthStatus.CRITICAL);
});

test("required Critical prevalece sobre opcional Warning en el global", () => {
  configurePlatformHealth({ storageReady: () => false, activeProviderInfo: () => null });
  assert.equal(getPlatformHealth().status, HealthStatus.CRITICAL);
});

test("evaluateComponent devuelve el modelo de salud completo; id desconocido → null", () => {
  const c = evaluateComponent("scheduler");
  assert.equal(c.component, "Monitoring Scheduler");
  assert.equal(c.version, "1.0.0");
  assert.ok(c.lastCheck && c.lastSuccessfulCheck && !c.lastFailedCheck);
  assert.ok(typeof c.description === "string" && c.description.length);
  assert.equal(evaluateComponent("nope"), null);
});

test("getHealthSummary incluye conteos globales + lista de componentes", () => {
  const s = getHealthSummary();
  assert.equal(s.status, HealthStatus.HEALTHY);
  assert.equal(s.items.length, 7);
  assert.equal(s.healthy, 7);
});
