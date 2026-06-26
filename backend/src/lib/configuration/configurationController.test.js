import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

process.env.CONFIG_DATA_DIR = join(tmpdir(), `bubu-config-ctrl-${randomUUID()}`);

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import * as c from "./configurationController.js";
import { DEFAULT_MONITORING_CONFIG } from "./monitoringConfigurationService.js";
import { DEFAULT_AI_CONFIG } from "./aiConfigurationService.js";

function mockRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(s) { this.statusCode = s; return this; },
    json(p) { this.body = p; return this; },
  };
}
const call = (fn, req = {}) => { const r = mockRes(); fn(req, r); return r; };

beforeEach(() => {
  call(c.monitoringReset);
  call(c.aiReset);
});

test("GET /configuration → resume los 4 dominios", () => {
  const r = call(c.summary);
  assert.deepEqual(r.body.domains.map((d) => d.domain), ["Monitoring", "Artificial Intelligence", "Platform", "General"]);
});

test("PUT /configuration/monitoring válido → 200 Configured", () => {
  const cfg = structuredClone(DEFAULT_MONITORING_CONFIG);
  cfg.scheduler.intervalMinutes = 15;
  const r = call(c.monitoringPut, { body: { configuration: cfg, updatedBy: "ana" } });
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.status, "Configured");
  assert.equal(call(c.monitoringGet).body.configuration.scheduler.intervalMinutes, 15);
});

test("PUT /configuration/monitoring inválido → 400 con errores", () => {
  const cfg = structuredClone(DEFAULT_MONITORING_CONFIG);
  cfg.scheduler.intervalMinutes = 0;
  const r = call(c.monitoringPut, { body: { configuration: cfg } });
  assert.equal(r.statusCode, 400);
  assert.ok(Array.isArray(r.body.errors) && r.body.errors.length > 0);
});

test("PUT /configuration/ai inválido → 400 y no cambia la config persistida", () => {
  const before = call(c.aiGet).body.configuration;
  const cfg = structuredClone(DEFAULT_AI_CONFIG);
  cfg.runtime.temperature = 5;
  const r = call(c.aiPut, { body: { configuration: cfg } });
  assert.equal(r.statusCode, 400);
  assert.deepEqual(call(c.aiGet).body.configuration, before);
});

test("POST /configuration/ai/reset → restaura defaults", () => {
  const cfg = structuredClone(DEFAULT_AI_CONFIG);
  cfg.provider.provider = "anthropic";
  call(c.aiPut, { body: { configuration: cfg } });
  call(c.aiReset);
  assert.equal(call(c.aiGet).body.configuration.provider.provider, "openai");
});

test("GET /configuration/general → solo lectura con versión y entorno", () => {
  const r = call(c.generalGet);
  assert.equal(r.body.configuration.application, "Renewal & Retention Agent");
  assert.ok(r.body.configuration.version);
  assert.ok(r.body.configuration.environment);
});
