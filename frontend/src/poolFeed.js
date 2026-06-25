/**
 * Feed de actividad del POOL (trabajo de fondo de BUBU sobre todos los clientes).
 * Es global (no por usuario), persistido en localStorage para que sobreviva
 * recargas, y notifica a quien escuche vía el evento "bubu-pool-activity".
 */
const KEY = "bubu_pool_feed";

export function getPoolFeed() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function logPoolActivity(label) {
  const feed = getPoolFeed();
  feed.unshift({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, label, at: Date.now() });
  localStorage.setItem(KEY, JSON.stringify(feed.slice(0, 80)));
  window.dispatchEvent(new Event("bubu-pool-activity"));
}
