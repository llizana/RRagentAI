import { request } from "../api.js";

/**
 * Cliente de Platform Activity (EPIC-07). Solo lectura. Reutiliza `request()`.
 */
const qs = (params = {}) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v != null && v !== "") p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const getActivities = (params) => request(`/api/admin/activity${qs(params)}`);
export const getActivity = (id) => request(`/api/admin/activity/${id}`);
export const getRecentActivities = (limit = 50) => request(`/api/admin/activity/recent?limit=${limit}`);
export const getActivitySummary = () => request("/api/admin/activity/summary");
