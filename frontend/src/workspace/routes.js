/**
 * Resolver de rutas del workspace (espejo del sitemap del backend).
 * Traduce una ruta de navegación a la apertura/enfoque de una ventana.
 */
const VIEW_LABEL = {
  consumo: "Consumo", facturacion: "Facturación", soporte: "Soporte", timeline: "Timeline",
  provisioning: "Provisioning", contrato: "Contrato", analisis: "Análisis", evidencia: "Evidencia",
};

/**
 * @param {string} path  ruta, ej. "/", "/cliente/abc", "/cliente/abc/facturacion"
 * @param {(type, props?, key?) => void} open  abridor de ventanas del Workspace
 */
export function navigate(path, open) {
  const clean = String(path || "").trim().replace(/\/+$/, "") || "/";
  if (clean === "/") return open("clientes");

  const m = clean.match(/^\/cliente\/([a-z0-9-]+)(?:\/([a-z]+))?$/i);
  if (!m) return;
  const [, id, view] = m;

  // Raíz del cliente o tabs que viven en el detalle → ventana de detalle.
  if (!view || view === "detalle" || view === "resumen") {
    return open("detalle", { id }, `detalle:${id}`);
  }
  // Paneles de datos (pizarra).
  return open("data", { id, view, title: `${VIEW_LABEL[view] ?? view} · ${id}` }, `data:${view}:${id}`);
}
