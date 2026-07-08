import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

// Repositorio de configuración aislado por proceso de test.
process.env.CONFIG_DATA_DIR = join(tmpdir(), `bubu-config-mon-${randomUUID()}`);

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MONITORING_CONFIG,
  getMonitoringConfiguration,
  getMonitoringDomain,
  saveMonitoringConfiguration,
  resetMonitoringConfiguration,
  validateMonitoringConfiguration,
} from "./monitoringConfigurationService.js";

const valid = () => structuredClone(DEFAULT_MONITORING_CONFIG);

beforeEach(() => resetMonitoringConfiguration("system"));

test("defaults: configuración válida out-of-the-box", () => {
  assert.equal(validateMonitoringConfiguration(getMonitoringConfiguration()).length, 0);
  assert.equal(getMonitoringConfiguration().scheduler.intervalMinutes, 60);
});

test("save válido → persiste y marca Configured con metadatos", () => {
  const cfg = valid();
  cfg.scheduler.intervalMinutes = 30;
  const dom = saveMonitoringConfiguration(cfg, "ana");
  assert.equal(dom.status, "Configured");
  assert.equal(dom.updatedBy, "ana");
  assert.ok(dom.lastUpdated);
  assert.equal(getMonitoringConfiguration().scheduler.intervalMinutes, 30, "persistió");
});

test("validación: rechaza intervalo 0, reintentos negativos, prioridad y umbrales solapados", () => {
  const cfg = valid();
  cfg.scheduler.intervalMinutes = 0;
  cfg.scheduler.retryAttempts = -1;
  cfg.programs.defaultPriority = "urgent";
  cfg.evaluationPolicies.healthThresholds = { critical: 80, warning: 50 };
  const errors = validateMonitoringConfiguration(cfg);
  assert.ok(errors.some((e) => e.includes("intervalMinutes")));
  assert.ok(errors.some((e) => e.includes("retryAttempts")));
  assert.ok(errors.some((e) => e.includes("defaultPriority")));
  assert.ok(errors.some((e) => e.includes("cannot overlap")));
});

test("save inválido → lanza 400 con errores y NO persiste (sin updates parciales)", () => {
  const before = getMonitoringConfiguration();
  const bad = valid();
  bad.scheduler.intervalMinutes = -5;
  assert.throws(
    () => saveMonitoringConfiguration(bad, "ana"),
    (err) => err.status === 400 && Array.isArray(err.errors) && err.errors.length > 0
  );
  assert.deepEqual(getMonitoringConfiguration(), before, "la configuración persistida no cambió");
});

test("reset → restaura defaults y marca Configured", () => {
  const cfg = valid();
  cfg.scheduler.intervalMinutes = 5;
  saveMonitoringConfiguration(cfg, "ana");
  const dom = resetMonitoringConfiguration("system");
  assert.equal(dom.status, "Configured");
  assert.equal(getMonitoringConfiguration().scheduler.intervalMinutes, 60);
});
