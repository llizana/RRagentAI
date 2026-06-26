import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

process.env.CONFIG_DATA_DIR = join(tmpdir(), `bubu-config-it-${randomUUID()}`);

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import * as api from "./configurationController.js";
import { DEFAULT_MONITORING_CONFIG } from "./monitoringConfigurationService.js";
import { DEFAULT_AI_CONFIG } from "./aiConfigurationService.js";

/**
 * Platform Configuration — Operational Readiness (EPIC-09 · STORY-05).
 *
 * Validación end-to-end del módulo a través de la capa API (controller →
 * servicios → repositorio): reproduce los cinco escenarios operativos. Las
 * configuraciones se validan, persisten y aplican a ejecuciones futuras; las
 * inválidas se rechazan sin updates parciales.
 */

function mockRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(s) { this.statusCode = s; return this; },
    json(p) { this.body = p; return this; },
  };
}
const call = (fn, req = {}) => { const r = mockRes(); fn(req, r); return r; };
const putMon = (cfg) => call(api.monitoringPut, { body: { configuration: cfg, updatedBy: "ana" } });
const getMon = () => call(api.monitoringGet).body;
const putAi = (cfg) => call(api.aiPut, { body: { configuration: cfg, updatedBy: "ana" } });
const getAi = () => call(api.aiGet).body;

beforeEach(() => { call(api.monitoringReset); call(api.aiReset); });

test("Scenario 1: configuración de monitoreo actualizada → validada y persistida", () => {
  const cfg = structuredClone(DEFAULT_MONITORING_CONFIG);
  cfg.programs.maxCustomersPerExecution = 50;
  const r = putMon(cfg);
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.status, "Configured");
  assert.equal(getMon().configuration.programs.maxCustomersPerExecution, 50, "persistido para ejecuciones futuras");
});

test("Scenario 2: cambia configuración del scheduler → nuevos parámetros persistidos", () => {
  const cfg = structuredClone(DEFAULT_MONITORING_CONFIG);
  cfg.scheduler.intervalMinutes = 15;
  cfg.scheduler.maxConcurrent = 5;
  putMon(cfg);
  const saved = getMon().configuration.scheduler;
  assert.equal(saved.intervalMinutes, 15);
  assert.equal(saved.maxConcurrent, 5);
});

test("Scenario 3: cambia el AI Provider → futuras peticiones usan el nuevo proveedor", () => {
  const cfg = structuredClone(DEFAULT_AI_CONFIG);
  cfg.provider.provider = "anthropic";
  cfg.model.defaultModel = "claude-opus";
  putAi(cfg);
  assert.equal(getAi().configuration.provider.provider, "anthropic");
  assert.equal(getAi().configuration.model.defaultModel, "claude-opus");
});

test("Scenario 4: plantilla de prompt actualizada → validada y almacenada", () => {
  const cfg = structuredClone(DEFAULT_AI_CONFIG);
  cfg.prompts = { findings: "Prompt de hallazgos actualizado." };
  const r = putAi(cfg);
  assert.equal(r.statusCode, 200);
  assert.equal(getAi().configuration.prompts.findings, "Prompt de hallazgos actualizado.");
});

test("Scenario 5: configuración inválida → 400 con errores y sin updates parciales", () => {
  const before = getMon().configuration;
  const bad = structuredClone(DEFAULT_MONITORING_CONFIG);
  bad.scheduler.intervalMinutes = 0;
  bad.programs.maxCustomersPerExecution = 25; // cambio "parcial" que NO debe persistir
  const r = putMon(bad);
  assert.equal(r.statusCode, 400);
  assert.ok(r.body.errors.length > 0);
  assert.deepEqual(getMon().configuration, before, "la configuración persistida no cambió");
});

test("resumen de configuración refleja los estados por dominio tras los cambios", () => {
  putMon(structuredClone(DEFAULT_MONITORING_CONFIG));
  const summary = call(api.summary).body;
  const monitoring = summary.domains.find((d) => d.domain === "Monitoring");
  assert.equal(monitoring.status, "Configured");
  assert.equal(monitoring.updatedBy, "ana");
  assert.equal(summary.domains.find((d) => d.domain === "General").status, "Configured");
});
