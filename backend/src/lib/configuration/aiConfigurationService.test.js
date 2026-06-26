import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

process.env.CONFIG_DATA_DIR = join(tmpdir(), `bubu-config-ai-${randomUUID()}`);

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_AI_CONFIG,
  DEFAULT_PROMPTS,
  getAIConfiguration,
  getAIDomain,
  saveAIConfiguration,
  resetAIConfiguration,
  validateAIConfiguration,
} from "./aiConfigurationService.js";

const valid = () => structuredClone(DEFAULT_AI_CONFIG);

beforeEach(() => resetAIConfiguration("system"));

test("defaults: configuración válida e incluye plantillas de prompt", () => {
  const cfg = getAIConfiguration();
  assert.equal(validateAIConfiguration(cfg).length, 0);
  assert.equal(cfg.prompts.findings, DEFAULT_PROMPTS.findings);
});

test("save válido cambia provider y modelo → persiste Configured", () => {
  const cfg = valid();
  cfg.provider.provider = "anthropic";
  cfg.model.defaultModel = "claude-opus";
  const dom = saveAIConfiguration(cfg, "ana");
  assert.equal(dom.status, "Configured");
  assert.equal(getAIConfiguration().provider.provider, "anthropic");
  assert.equal(getAIConfiguration().model.defaultModel, "claude-opus");
});

test("validación: temperature fuera de rango, maxTokens<=0, provider inválido, prompt vacío", () => {
  const cfg = valid();
  cfg.runtime.temperature = 3;
  cfg.runtime.maxTokens = 0;
  cfg.provider.provider = "skynet";
  cfg.prompts = { findings: "   " };
  const errors = validateAIConfiguration(cfg);
  assert.ok(errors.some((e) => e.includes("temperature")));
  assert.ok(errors.some((e) => e.includes("maxTokens")));
  assert.ok(errors.some((e) => e.includes("provider.provider must be one of")));
  assert.ok(errors.some((e) => e.includes("prompts.findings cannot be empty")));
});

test("save inválido → 400 con errores y sin persistir", () => {
  const before = getAIConfiguration();
  const bad = valid();
  bad.runtime.temperature = 9;
  assert.throws(
    () => saveAIConfiguration(bad, "ana"),
    (err) => err.status === 400 && err.errors.length > 0
  );
  assert.deepEqual(getAIConfiguration(), before);
});

test("guardar plantilla de prompt la persiste en archivo independiente", () => {
  const cfg = valid();
  cfg.prompts = { findings: "Nuevo prompt de hallazgos." };
  saveAIConfiguration(cfg, "ana");
  assert.equal(getAIConfiguration().prompts.findings, "Nuevo prompt de hallazgos.");
  // el reset restaura el default de la plantilla
  resetAIConfiguration("system");
  assert.equal(getAIConfiguration().prompts.findings, DEFAULT_PROMPTS.findings);
});
