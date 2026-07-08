import { request } from "../api.js";

/**
 * Cliente del frontend para la API de Monitoring Programs (EPIC-02 · STORY-04).
 * Reutiliza el helper `request()` (mismo manejo de errores; los errores de
 * validación llegan en `err.errors`). No contiene lógica de negocio: la
 * validación es responsabilidad del backend.
 */
const BASE = "/api/admin/programs";
const jsonOpts = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const listPrograms = () => request(BASE);
export const getProgram = (id) => request(`${BASE}/${id}`);
export const createProgram = (data) => request(BASE, jsonOpts("POST", data));
export const updateProgram = (id, data) => request(`${BASE}/${id}`, jsonOpts("PUT", data));
export const deleteProgram = (id) => request(`${BASE}/${id}`, { method: "DELETE" });
