import { request } from "../api.js";

/**
 * Cliente del frontend para la API del Scheduler (EPIC-03 · STORY-04).
 * Reutiliza el helper `request()`. Sin lógica de scheduling: solo invoca la API.
 */
const ADMIN = "/api/admin";
const post = (path) => request(path, { method: "POST" });

export const getSchedulerStatus = () => request(`${ADMIN}/scheduler`);
export const startScheduler = () => post(`${ADMIN}/scheduler/start`);
export const stopScheduler = () => post(`${ADMIN}/scheduler/stop`);
export const runProgram = (id) => post(`${ADMIN}/programs/${id}/run`);
export const listExecutions = () => request(`${ADMIN}/executions`);
export const getExecution = (id) => request(`${ADMIN}/executions/${id}`);
