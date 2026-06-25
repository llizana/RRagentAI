export async function request(path, options) {
  const res = await fetch(path, options);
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
export const getWatchlist = () => request("/api/agent/watchlist");
export const runReview = () => request("/api/agent/run", { method: "POST" });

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

export const chat = (message, history, customerId, focusId, lang, owner) =>
  request("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history, customerId, focusId, lang, owner, rules: localStorage.getItem("bubu_rules") || undefined }),
  });
