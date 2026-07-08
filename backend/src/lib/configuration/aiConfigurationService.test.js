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
  getRuntimeParams,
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

test("getRuntimeParams mapea a nombres de la API y refleja cambios guardados", () => {
  const def = getRuntimeParams();
  assert.deepEqual(Object.keys(def).sort(), ["frequency_penalty", "max_tokens", "presence_penalty", "temperature", "top_p"]);
  assert.equal(def.temperature, 0.7);
  assert.equal(def.max_tokens, 4096);
  const cfg = valid();
  cfg.runtime.temperature = 0.2;
  cfg.runtime.maxTokens = 800;
  saveAIConfiguration(cfg, "ana");
  assert.equal(getRuntimeParams().temperature, 0.2);
  assert.equal(getRuntimeParams().max_tokens, 800, "el AI Agent usaría el max_tokens configurado");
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
