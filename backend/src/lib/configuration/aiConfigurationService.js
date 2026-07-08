import { readDomain, writeDomain } from "./configStore.js";
import { PromptTemplate } from "../../db/index.js";

/**
 * AI Configuration Service (EPIC-09 · STORY-03).
 *
 * Gestiona la configuración del Agente de IA: proveedor, modelo, parámetros de
 * runtime, feature flags y plantillas de prompt. Solo configura comportamiento;
 * NO ejecuta inferencia (eso es responsabilidad del AI Agent). Arquitectura
 * provider-independent: añadir proveedores no requiere tocar lógica de negocio.
 * Los cambios aplican a peticiones de IA futuras. Persistencia vía Configuration
 * Repository (JSON); las plantillas de prompt viven en MongoDB con el mismo
 * patrón write-behind cache que el resto de los datos de cliente (dataStore.js).
 */

const FILE = "ai-configuration.json";

export const AI_PROVIDERS = ["openai", "azure-openai", "anthropic", "google-gemini", "local"];
export const PROMPT_IDS = ["findings", "recommendations", "executive-summary"];

export const DEFAULT_AI_CONFIG = Object.freeze({
  provider: { provider: "openai", endpoint: "", apiVersion: "", organization: "" },
  model: { defaultModel: "gpt-4o-mini", fallbackModel: "gpt-4o-mini" },
  runtime: { temperature: 0.7, maxTokens: 8192, topP: 1, presencePenalty: 0, frequencyPenalty: 0, timeoutSeconds: 60, retryAttempts: 1 },
  features: { findings: true, recommendations: true, executiveSummary: true, policyEvaluation: true, rootCauseAnalysis: false },
});

export const DEFAULT_PROMPTS = Object.freeze({
  findings: "Analiza el historial del cliente e identifica hallazgos (findings) operativos relevantes.",
  recommendations: "A partir de los hallazgos, propón recomendaciones accionables de retención.",
  "executive-summary": "Redacta un resumen ejecutivo claro del estado de salud del cliente.",
});

const isNum = (n) => typeof n === "number" && Number.isFinite(n);
const isInt = (n) => Number.isInteger(n);
const inRange = (n, lo, hi) => isNum(n) && n >= lo && n <= hi;

// ── Prompts: cache en memoria + MongoDB (write-behind, igual que dataStore.js) ─

const promptCache = new Map(); // prompt_id → content

/** Escribe en MongoDB sin bloquear al caller. Errores van a stderr. */
function mongoWrite(promise) {
  promise.catch((err) => console.error("[DB] write error:", err.message));
}

/** Carga las plantillas de prompt desde MongoDB al cache. Llamar una vez al boot. */
export async function loadPrompts() {
  promptCache.clear();
  try {
    const docs = await PromptTemplate.find({}).lean();
    for (const doc of docs) promptCache.set(doc.prompt_id, doc.content);
  } catch (err) {
    console.error("[DB] No se pudieron cargar los prompts:", err.message);
  }
  return promptCache.size;
}

function writePrompt(id, content) {
  promptCache.set(id, content);
  mongoWrite(
    PromptTemplate.findOneAndUpdate(
      { prompt_id: id },
      { $set: { content } },
      { upsert: true }
    )
  );
}

/** Valida la configuración de IA (incluye prompts si vienen). Devuelve errores. */
export function validateAIConfiguration(cfg) {
  const errors = [];
  if (!cfg || typeof cfg !== "object") return ["configuration is required"];

  const p = cfg.provider ?? {};
  if (!p.provider) errors.push("provider.provider is mandatory");
  else if (!AI_PROVIDERS.includes(p.provider)) errors.push(`provider.provider must be one of: ${AI_PROVIDERS.join(", ")}`);

  const m = cfg.model ?? {};
  if (!m.defaultModel || typeof m.defaultModel !== "string") errors.push("model.defaultModel is mandatory");

  const r = cfg.runtime ?? {};
  if (!inRange(r.temperature, 0, 2)) errors.push("runtime.temperature must be between 0.0 and 2.0");
  if (!isInt(r.maxTokens) || r.maxTokens <= 0) errors.push("runtime.maxTokens must be greater than zero");
  if (!inRange(r.topP, 0, 1)) errors.push("runtime.topP must be between 0.0 and 1.0");
  if (!inRange(r.presencePenalty, -2, 2)) errors.push("runtime.presencePenalty must be between -2.0 and 2.0");
  if (!inRange(r.frequencyPenalty, -2, 2)) errors.push("runtime.frequencyPenalty must be between -2.0 and 2.0");
  if (!isInt(r.timeoutSeconds) || r.timeoutSeconds <= 0) errors.push("runtime.timeoutSeconds must be positive");
  if (!isInt(r.retryAttempts) || r.retryAttempts < 0) errors.push("runtime.retryAttempts cannot be negative");

  const f = cfg.features ?? {};
  for (const flag of ["findings", "recommendations", "executiveSummary", "policyEvaluation", "rootCauseAnalysis"]) {
    if (typeof f[flag] !== "boolean") errors.push(`features.${flag} must be a boolean`);
  }

  if (cfg.prompts != null) {
    if (typeof cfg.prompts !== "object") errors.push("prompts must be an object");
    else {
      for (const [id, content] of Object.entries(cfg.prompts)) {
        if (!PROMPT_IDS.includes(id)) errors.push(`prompts.${id} is not a known template`);
        else if (typeof content !== "string" || !content.trim()) errors.push(`prompts.${id} cannot be empty`);
      }
    }
  }
  return errors;
}

function readPrompts() {
  const out = {};
  for (const id of PROMPT_IDS) out[id] = promptCache.get(id) ?? DEFAULT_PROMPTS[id];
  return out;
}

/** Configuración efectiva de IA (núcleo + plantillas de prompt). */
export function getAIConfiguration() {
  const core = readDomain(FILE, DEFAULT_AI_CONFIG).configuration;
  return { ...core, prompts: readPrompts() };
}

/**
 * Parámetros de runtime listos para la API de chat (nombres OpenAI). El AI Agent
 * los aplica en cada llamada para que la configuración de IA tenga efecto real.
 * Provider-independent: todos los proveedores OpenAI-compatibles los aceptan.
 */
export function getRuntimeParams() {
  const r = getAIConfiguration().runtime ?? {};
  return {
    temperature: r.temperature,
    max_tokens: r.maxTokens,
    top_p: r.topP,
    presence_penalty: r.presencePenalty,
    frequency_penalty: r.frequencyPenalty,
  };
}

/** Dominio completo para la API (estado + metadatos + configuración). */
export function getAIDomain() {
  const d = readDomain(FILE, DEFAULT_AI_CONFIG);
  const configuration = { ...d.configuration, prompts: readPrompts() };
  const valid = validateAIConfiguration(configuration).length === 0;
  return {
    domain: "Artificial Intelligence",
    status: !d.saved ? "Requires Review" : valid ? "Configured" : "Incomplete",
    lastUpdated: d.lastUpdated,
    updatedBy: d.updatedBy,
    configuration,
  };
}

/**
 * Valida y persiste la configuración de IA. Las plantillas de prompt (si vienen
 * en `cfg.prompts`) se guardan en MongoDB. Lanza 400 con errores si es inválida
 * (no persiste nada).
 */
export function saveAIConfiguration(cfg, updatedBy = "admin") {
  const errors = validateAIConfiguration(cfg);
  if (errors.length) throw Object.assign(new Error("Invalid AI configuration"), { status: 400, errors });
  const { prompts, ...core } = cfg;
  writeDomain(FILE, core, updatedBy);
  if (prompts) for (const [id, content] of Object.entries(prompts)) writePrompt(id, content);
  return getAIDomain();
}

/** Restaura defaults de configuración y de todas las plantillas de prompt. */
export function resetAIConfiguration(updatedBy = "system") {
  writeDomain(FILE, structuredClone(DEFAULT_AI_CONFIG), updatedBy);
  for (const id of PROMPT_IDS) writePrompt(id, DEFAULT_PROMPTS[id]);
  return getAIDomain();
}
