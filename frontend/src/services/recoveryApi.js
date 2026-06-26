import { request } from "../api.js";

/**
 * Cliente de Recovery Activities (EPIC-06 · STORY-02). Reutiliza `request()`.
 * Solo invoca la API; las actividades nunca modifican la Customer Health.
 */
const BASE = "/api/recovery";
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const getActivities = (customerId) => request(`${BASE}/${customerId}/activities`);
export const createActivity = (customerId, data) => request(`${BASE}/${customerId}/activities`, json("POST", data));
export const updateActivity = (activityId, patch) => request(`${BASE}/activities/${activityId}`, json("PUT", patch));
export const deleteActivity = (activityId) => request(`${BASE}/activities/${activityId}`, { method: "DELETE" });

export const getFollowUps = (customerId) => request(`${BASE}/${customerId}/follow-ups`);
export const createFollowUp = (customerId, data) => request(`${BASE}/${customerId}/follow-ups`, json("POST", data));
export const updateFollowUp = (id, patch) => request(`${BASE}/follow-ups/${id}`, json("PUT", patch));
export const deleteFollowUp = (id) => request(`${BASE}/follow-ups/${id}`, { method: "DELETE" });

export const getValidation = (customerId) => request(`${BASE}/${customerId}/validation`);
export const createValidation = (customerId, data) => request(`${BASE}/${customerId}/validation`, json("POST", data));
export const getRecoveryHistory = (customerId) => request(`${BASE}/${customerId}/history`);
