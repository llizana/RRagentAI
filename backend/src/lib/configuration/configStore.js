import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

/**
 * Configuration Repository (EPIC-09). Única fuente de verdad de la configuración
 * de plataforma: persistencia en JSON dentro de backend/data. El directorio base
 * es overridable por env (CONFIG_DATA_DIR) para aislar los tests. La configuración
 * es independiente del estado de runtime; los cambios aplican a ejecuciones futuras.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_DIR = join(__dirname, "..", "..", "..", "data");
const baseDir = () => process.env.CONFIG_DATA_DIR || DEFAULT_DIR;

export function configBaseDir() {
  return baseDir();
}

/** Merge profundo (objetos planos); los arrays y escalares del override ganan. */
export function mergeDeep(base, over) {
  if (Array.isArray(base) || typeof base !== "object" || base === null) return over ?? base;
  const out = { ...base };
  for (const [k, v] of Object.entries(over ?? {})) {
    out[k] = v && typeof v === "object" && !Array.isArray(v) ? mergeDeep(base?.[k] ?? {}, v) : v;
  }
  return out;
}

function readRaw(filename) {
  const file = join(baseDir(), filename);
  if (!existsSync(file)) return null;
  try {
    const obj = JSON.parse(readFileSync(file, "utf-8"));
    return obj && typeof obj === "object" ? obj : null;
  } catch {
    return null;
  }
}

/**
 * Lee un dominio de configuración. Devuelve la config (merge de defaults +
 * persistida), metadatos y si ya fue guardada alguna vez.
 */
export function readDomain(filename, defaults) {
  const stored = readRaw(filename);
  if (!stored || !stored.configuration) {
    return { configuration: structuredClone(defaults), lastUpdated: null, updatedBy: null, saved: false };
  }
  return {
    configuration: mergeDeep(defaults, stored.configuration),
    lastUpdated: stored.lastUpdated ?? null,
    updatedBy: stored.updatedBy ?? null,
    saved: true,
  };
}

/** Persiste un dominio con metadatos (lastUpdated/updatedBy). */
export function writeDomain(filename, configuration, updatedBy) {
  const dir = baseDir();
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const payload = { configuration, lastUpdated: new Date().toISOString(), updatedBy: updatedBy || "admin" };
  writeFileSync(join(dir, filename), JSON.stringify(payload, null, 2));
  return { ...payload, saved: true };
}

/** Lee/escribe texto plano (plantillas de prompt) bajo data/<subpath>. */
export function readText(subpath, fallback = "") {
  const file = join(baseDir(), subpath);
  if (!existsSync(file)) return fallback;
  try { return readFileSync(file, "utf-8"); } catch { return fallback; }
}
export function writeText(subpath, content) {
  const file = join(baseDir(), subpath);
  const dir = dirname(file);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(file, content);
  return content;
}
