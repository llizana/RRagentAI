import { request } from "../api.js";

/**
 * Cliente del Operational Work Queue (EPIC-05 · STORY-04).
 * Reutiliza `request()`. Sin lógica de negocio: solo invoca la API.
 */
const BASE = "/api/admin";
const jsonPost = (path, body) => request(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const jsonPut = (path, body) => request(path, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const getWorkQueue = () => request(`${BASE}/work-queue`);
export const assignCustomer = (customerId, executive) => jsonPost(`${BASE}/work-queue/${customerId}/assign`, { executive });
export const reassignCustomer = (customerId, executive) => jsonPut(`${BASE}/work-queue/${customerId}/reassign`, { executive });
