async function request(path, options) {
  const res = await fetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`);
  return data;
}

export const getCustomers = () => request("/api/customers");
export const getCustomer = (id) => request(`/api/customers/${id}`);
export const getAnalysis = (id) => request(`/api/customers/${id}/analysis`);
export const getWatchlist = () => request("/api/agent/watchlist");
export const runReview = () => request("/api/agent/run", { method: "POST" });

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

export const chat = (message, history, customerId) =>
  request("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history, customerId, rules: localStorage.getItem("bubu_rules") || undefined }),
  });
