/**
 * Mapa de navegación del workspace — fuente de verdad de las rutas.
 *
 * BUBU lee este "sitemap" para mapear lo que pide el usuario a una ruta exacta
 * (y abrir/enfocar la ventana correcta), y para entender el contexto jerárquico:
 * el cliente en foco es la raíz; los paneles son sus hijos.
 */
export const ROUTES = [
  { path: "/", label: "Portafolio (clientes en riesgo)", contains: "lista de clientes con estado/prioridad/riesgo" },
  { path: "/cliente/:id", label: "Detalle del cliente (raíz)", contains: "resumen, health score, tarjetas por dominio y análisis" },
  { path: "/cliente/:id/consumo", label: "Consumo", contains: "lecturas, gráfico/tendencia de consumo, peak_demand, caídas, medidor sin lectura" },
  { path: "/cliente/:id/facturacion", label: "Facturación", contains: "facturas, mora, saldo pendiente y las DISPUTAS de facturación" },
  { path: "/cliente/:id/soporte", label: "Soporte", contains: "tickets, severidad, SLA/incumplimientos, CSAT" },
  { path: "/cliente/:id/timeline", label: "Timeline", contains: "historial de eventos del cliente" },
  { path: "/cliente/:id/provisioning", label: "Provisioning", contains: "contrato, renovación, valor anual, puntos de servicio y medidores" },
  { path: "/cliente/:id/analisis", label: "Análisis", contains: "hallazgos de la IA: causa raíz, evidencia y recomendaciones" },
  { path: "/cliente/:id/acciones", label: "Acciones", contains: "checklist de acciones inmediatas, corto plazo y renovación para trabajar con el cliente" },
  { path: "/cliente/:id/evidencia", label: "Evidencia", contains: "fuentes de datos disponibles del cliente" },
];

/** Texto del mapa de rutas para inyectar en el prompt. */
export function buildSitemap() {
  return ROUTES.map((r) => `- ${r.path} → ${r.label}: ${r.contains}`).join("\n");
}

/** Normaliza: minúsculas y sin acentos, para matching tolerante. */
export const strip = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/**
 * Apodos/alias por panel (ES + EN, por raíces para tolerar plurales y typos
 * comunes). Fuente de verdad para que el usuario pueda "llamar" a cada panel
 * de muchas formas. Ej.: "facturación", "billing", "factura", "faturacion".
 */
export const PANEL_ALIASES = {
  consumo: ["consumo", "consumption", "lectur", "medidor", "pico", "peak", "kwh", "mwh", "m3", "grafic", "chart", "demanda", "uso ", "energ", "reading", "meter", "usage", "tendencia", "trend"],
  facturacion: ["factur", "fatur", "billing", "bill ", "invoice", "mora", "saldo", "balance", "cobro", "pago", "paymen", "disput", "overdue", "cargo"],
  soporte: ["soporte", "support", "ticket", "sla", "csat", "incidenc", "averia", "outage", "corte", "queja", "complaint", "helpdesk", "mesa de ayuda"],
  timeline: ["timeline", "linea de tiempo", "historial", "history", "evento", "event", "cronolog", "actividad"],
  provisioning: ["provision", "contrato", "contract", "renovac", "renewal", "puntos de servicio", "service point", "termino", "terms", "clausula", "clause", "enrol", "enrollm", "onboard", "alta", "incorporac", "dado de alta", "inicio del servicio", "activacion", "activation"],
  analisis: ["analisis", "analysis", "hallazgo", "finding", "causa", "root cause", "insight", "diagnost"],
  acciones: ["accion", "action", "tomar accion", "paso a seguir", "siguiente paso", "next step", "que hacemos", "que hacer", "resolver", "solucionar", "solucionar", "remediar", "medida", "plan de accion", "action plan", "checklist", "tarea", "task", "pendiente"],
  evidencia: ["evidencia", "evidence", "fuente", "source", "sustento"],
};

/** Devuelve el panel cuyos alias matchean el mensaje, o null. */
export function matchPanel(message) {
  const m = strip(message);
  for (const [view, aliases] of Object.entries(PANEL_ALIASES)) {
    if (aliases.some((a) => m.includes(strip(a)))) return view;
  }
  return null;
}
