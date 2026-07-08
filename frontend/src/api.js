// Si hay un túnel de backend configurado (VITE_API_BASE), las llamadas van directo
// a ese túnel en vez de pasar por el proxy de Vite (evita timeout de Cloudflare).
const API_BASE = import.meta.env.VITE_API_BASE ?? "";

export async function request(path, options) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error ?? `Error ${res.status}`);
    err.status = res.status;
    err.errors = data.errors; // lista de errores de validación, si la hay
    throw err;
  }
  return data;
}

export const getCustomers = () => request("/api/customers");
export const getCustomer = (id) => request(`/api/customers/${id}`);
export const createMockCustomer = (name, owner, lang) =>
  request("/api/customers/mock", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, owner, lang }),
  });
export const claimCustomer = (id, owner) =>
  request(`/api/customers/${id}/claim`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ owner }),
  });
export const releaseCustomer = (id) => request(`/api/customers/${id}/release`, { method: "POST" });
export const getAnalysis = (id) => request(`/api/customers/${id}/analysis`);
export const analyzeCustomer = (id) => request(`/api/agent/${id}/analyze`, { method: "POST" });
export const getWatchlist = () => request("/api/agent/watchlist");
export const runReview = () => request("/api/agent/run", { method: "POST" });
export const getPipelineStats  = () => request("/api/admin/pipeline-stats");
export const getRecentBeats    = (limit = 8) => request(`/api/admin/beats/recent?limit=${limit}`);
export const getRecentEvents   = (limit = 20) => request(`/api/admin/events/recent?limit=${limit}`);

export const getUsage = () => request("/api/ai/usage");
export const getProvider = () => request("/api/provider");
export const setProvider = (id) =>
  request("/api/provider", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
export const addProvider = (cfg) =>
  request("/api/provider/add", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cfg),
  });


export const chat = (message, history, customerId, focusId, lang, owner, openPanels) =>
  request("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history, customerId, focusId, lang, owner, openPanels, rules: localStorage.getItem("bubu_rules") || undefined }),
  });
