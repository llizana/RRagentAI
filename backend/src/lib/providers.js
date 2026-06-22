import OpenAI from "openai";

// Proveedores base (configurados por .env).
const REGISTRY = {
  openai: { label: "OpenAI", keyEnv: "OPENAI_API_KEY", baseUrlEnv: null, modelEnv: "OPENAI_MODEL", defaultModel: "gpt-4o-mini" },
  geai: { label: "Globant GEAI", keyEnv: "GEAI_API_KEY", baseUrlEnv: "GEAI_BASE_URL", modelEnv: "GEAI_MODEL", defaultModel: "globant_dgx/GLM-4.6" },
  deepseek: { label: "DeepSeek", keyEnv: "DEEPSEEK_API_KEY", baseUrlEnv: "DEEPSEEK_BASE_URL", defaultBaseUrl: "https://api.deepseek.com", modelEnv: "DEEPSEEK_MODEL", defaultModel: "deepseek-chat" },
};

// Proveedores añadidos en caliente desde el panel de configuración (en memoria).
const runtime = new Map(); // id -> { label, apiKey, baseURL, model }

let active = null;
const clients = new Map();

const isStatic = (id) => Object.prototype.hasOwnProperty.call(REGISTRY, id);
const apiKey = (id) => (isStatic(id) ? process.env[REGISTRY[id].keyEnv] : runtime.get(id)?.apiKey);
const baseUrl = (id) => (isStatic(id) ? (process.env[REGISTRY[id].baseUrlEnv] || REGISTRY[id].defaultBaseUrl) : runtime.get(id)?.baseURL);
const modelOf = (id) => (isStatic(id) ? (process.env[REGISTRY[id].modelEnv] || REGISTRY[id].defaultModel) : runtime.get(id)?.model);
const labelOf = (id) => (isStatic(id) ? REGISTRY[id].label : (runtime.get(id)?.label || id));
const allIds = () => [...Object.keys(REGISTRY), ...runtime.keys()];

export function isAvailable(id) {
  if (isStatic(id)) {
    const cfg = REGISTRY[id];
    if (!apiKey(id)) return false;
    if (cfg.baseUrlEnv && !baseUrl(id)) return false;
    return true;
  }
  return runtime.has(id) && !!apiKey(id) && !!modelOf(id);
}

export function listProviders() {
  return allIds().map((id) => ({ id, label: labelOf(id), model: modelOf(id), available: isAvailable(id), custom: !isStatic(id) }));
}

export function getActiveProvider() {
  if (active && isAvailable(active)) return active;
  const desired = process.env.ACTIVE_PROVIDER;
  active = (desired && isAvailable(desired)) ? desired : allIds().find(isAvailable) ?? null;
  return active;
}

export function setActiveProvider(id) {
  if (!isStatic(id) && !runtime.has(id)) throw new Error(`Proveedor desconocido: ${id}`);
  if (!isAvailable(id)) throw new Error(`Proveedor '${id}' no configurado (falta API key, base URL o modelo).`);
  active = id;
  return active;
}

/** Registra un proveedor OpenAI-compatible en caliente (en memoria). */
export function addProvider({ id, label, apiKey: key, baseURL, model }) {
  const cleanId = String(id || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
  if (!cleanId) throw new Error("El id es obligatorio (solo letras, números, - o _).");
  if (REGISTRY[cleanId]) throw new Error("Ese id ya existe como proveedor base.");
  if (!key || !model) throw new Error("apiKey y model son obligatorios.");
  runtime.set(cleanId, { label: (label || cleanId).trim(), apiKey: String(key).trim(), baseURL: baseURL ? String(baseURL).trim() : undefined, model: String(model).trim() });
  clients.delete(cleanId);
  return { id: cleanId, label: labelOf(cleanId), model: modelOf(cleanId) };
}

export function getModel() {
  const id = getActiveProvider();
  return id ? modelOf(id) : "gpt-4o-mini";
}

export function jsonModeEnabled() {
  return process.env.OPENAI_JSON_MODE !== "false";
}

export function getActiveInfo() {
  const id = getActiveProvider();
  return id ? { id, label: labelOf(id), model: modelOf(id) } : null;
}

/** Lazily build (and cache) an OpenAI-compatible client for the active provider. */
export function getClient() {
  const id = getActiveProvider();
  if (!id) throw new Error("Ningún proveedor de IA está configurado en el backend.");
  if (!clients.has(id)) {
    clients.set(id, new OpenAI({
      apiKey: apiKey(id),
      ...(baseUrl(id) ? { baseURL: baseUrl(id) } : {}),
    }));
  }
  return clients.get(id);
}
