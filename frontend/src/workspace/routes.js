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
export function navigate(path, open, resolveName) {
  const clean = String(path || "").trim().replace(/\/+$/, "") || "/";
  if (clean === "/") return open("clientes");

  const m = clean.match(/^\/cliente\/([a-z0-9-]+)(?:\/([a-z]+))?$/i);
  if (!m) return;
  const [, rawId, view] = m;

  // Normaliza a ID canónico (el resolveName ya hace búsqueda case-insensitive)
  const name = resolveName?.(rawId);
  const id = rawId; // el backend ya resuelve case-insensitive

  // Raíz del cliente o tabs que viven en el detalle → ventana de detalle.
  // Siempre resetea a "Resumen" para no heredar el tab anterior si la ventana ya estaba abierta.
  if (!view || view === "detalle" || view === "resumen") {
    return open("detalle", { id, initialTab: "Resumen", ...(name ? { title: name } : {}) }, `detalle:${id}`);
  }
  if (view === "acciones") {
    return open("detalle", { id, initialTab: "Acciones", ...(name ? { title: name } : {}) }, `detalle:${id}`);
  }
  if (view === "analisis") {
    return open("detalle", { id, initialTab: "Análisis", ...(name ? { title: name } : {}) }, `detalle:${id}`);
  }
  // Paneles de datos (pizarra).
  const viewLabel = VIEW_LABEL[view] ?? view;
  return open("data", { id, view, title: name ? `${viewLabel} · ${name}` : `${viewLabel} · ${id}` }, `data:${view}:${id}`);
}
