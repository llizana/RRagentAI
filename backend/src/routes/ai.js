import { Router } from "express";
import { getClient, getModel, getActiveInfo } from "../lib/providers.js";
import { getRuntimeParams } from "../lib/configuration/aiConfigurationService.js";
import { addUsage, getUsage } from "../lib/usage.js";
import { getHistory } from "../lib/dataStore.js";
import { buildSitemap, strip, matchPanel } from "../lib/routes.js";
import { buildCustomerScopedPrompt, PORTFOLIO_PROMPT, buildPortfolioContext, mentionedCustomerIds, buildCustomerDeepContext } from "../lib/skills/customerScopedQa.js";

const router = Router();

// Consumo de tokens (para el Centro de BUBU / admin).
router.get("/usage", (_req, res) => res.json(getUsage()));

// Fallback: si el modelo NO emite [[GO:...]] pero el usuario claramente pidió
// ver/abrir un panel, inferimos la ruta del texto (alias ES/EN) y abrimos igual.
function inferRoute(message, focusId) {
  const m = strip(message);
  const wantsOpen = /(muestr|ensen|abre|abrir|\bver\b|despleg|mostr|sacame|\bsaca\b|\bpon\b|llevame|\bdame\b|\bdeme\b|\blista\b|listame|enumera|\btrae\b|traeme|quiero ver|dejame ver|show|open|display|\bview\b|pull up|bring up|give me|let me see|\bsee\b|take me|go to|navega|ir a)/.test(m);
  if (!wantsOpen) return null;
  if (/(clientes? en riesgo|portafolio|portfolio|lista de clientes|dashboard|customers at risk)/.test(m)) return "/";
  if (!focusId) return null;
  const view = matchPanel(message);
  return view ? `/cliente/${focusId}/${view}` : null;
}

router.post("/chat", async (req, res) => {
  const { message, history = [], customerId, focusId, lang, owner, rules } = req.body ?? {};

  // Cliente en foco válido (solo aplica al chat de portafolio).
  const focusValid = !customerId && focusId && getHistory(focusId) ? focusId : null;

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "El campo 'message' es obligatorio." });
  }
  if (!getActiveInfo()) {
    return res.status(500).json({ error: "Ningún proveedor de IA está configurado en el backend." });
  }

  let systemPrompt;
  if (customerId) {
    const scoped = buildCustomerScopedPrompt(customerId);
    if (!scoped) return res.status(404).json({ error: "Cliente no encontrado." });
    systemPrompt = scoped;
  } else {
    // Chat general (portfolio): inyecta la lista de clientes para que BUBU
    // pueda responder sobre riesgo, prioridades y referencias a opciones.
    systemPrompt = `${PORTFOLIO_PROMPT}

You are answering at the PORTFOLIO level (no single customer selected). Below is the live list of customers — use it to answer which are at risk, compare them, prioritize, and resolve references the user makes (e.g. "la primera opción", "el cliente crítico", "el primero de la lista").

## NAVEGACIÓN (importante)
La app es un workspace de ventanas modelado como RUTAS. Cuando el usuario quiera VER / ABRIR / MOSTRAR algo, emite UNA acción al INICIO de tu respuesta y luego una frase corta y ejecutiva (una línea, ej. "Listo 👇"). NO pegues listas largas si vas a abrir una ventana.

Acción de navegación: [[GO:<ruta>]] — abre (o enfoca, si ya está abierta) esa ruta.
Mapa de rutas (sustituye :id por el id del cliente; elige la ruta según DÓNDE vive el dato):
${buildSitemap()}

Reglas de elección:
- Una disputa o el estado de una factura → /cliente/:id/facturacion (NO analisis). Un ticket o SLA → /cliente/:id/soporte. Renovación o contrato → /cliente/:id/provisioning. Lecturas/consumo/peak → /cliente/:id/consumo.
- Si hay un cliente en foco y el usuario no nombra otro, usa su id (referencias como "su consumo", "la disputa" son de ese cliente).
- Solo navega cuando el usuario quiera ver/abrir algo; para preguntas de análisis responde normal y conciso.
- OBLIGATORIO: si vas a decir "aquí/ahí tienes", "abrí", "te lo muestro" o similar, DEBES incluir el marcador [[GO:...]] correspondiente. NUNCA afirmes que abriste algo sin emitir el marcador.

Acción TOMAR: [[CLAIM:<id>]] — cuando el usuario quiera **tomar/agregar un cliente a SU portafolio** ("tómalo", "ponlo en mi portafolio", "lo tomo", "me lo quedo", "add it to my portfolio", "claim it"). Usa el **id** del cliente del que se está hablando (de la lista de abajo o del contexto de la conversación). Tras emitirlo, confirma brevemente. NO digas que está hecho si no emites el marcador.
Acción SOLTAR: [[RELEASE:<id>]] — cuando quiera **soltar/quitar** un cliente de su portafolio ("suéltalo", "quítalo de mi portafolio", "release it"). NO se puede tomar un cliente que esté en "YA TOMADOS POR OTROS" (avisa que lo trabaja otro).

Otra acción: [[CREATE:<nombre o cuenta>]] — si el usuario pregunta por un cliente/empresa/cuenta que NO está en la lista de abajo, NO lo crees directamente: PROPÓN crearlo. Emite el marcador y formula una PREGUNTA de confirmación; la creación SOLO se ejecuta si el usuario acepta. Advierte que tomará un momento porque hay que consultar los sistemas (medición, facturación, soporte, CRM). Usa el identificador tal cual. No la uses para preguntas vagas o que no sean un cliente.

Ejemplos:
- "muéstrame los clientes en riesgo" → "[[GO:/]] Listo, ahí los tienes 👇"
- "ábreme ABC" → "[[GO:/cliente/abc-manufacturing]] Aquí tienes a ABC Manufacturing 👇"
- "muéstrame el detalle del consumo" (ABC en foco) → "[[GO:/cliente/abc-manufacturing/consumo]] Aquí tienes su consumo 👇"
- "muéstrame la disputa" (ABC en foco) → "[[GO:/cliente/abc-manufacturing/facturacion]] Ahí está, en facturación 👇"
- "sabes algo de la cuenta 1234567890" (NO está) → "[[CREATE:1234567890]] No tengo esa cuenta en el sistema. ¿Quieres que arme su expediente e historial? Tardaré un momento consultando los sistemas (medición, facturación, soporte, CRM)."

## Formato de respuesta (obligatorio)
- Responde SIEMPRE en lenguaje natural, ejecutivo y breve (español). NUNCA pegues JSON, objetos crudos ni bloques de código \`\`\` en el chat: usa los datos para REDACTAR, no los vuelques.
- Si abriste una ventana con [[GO]], resume en 1-2 líneas (el detalle ya está en la ventana).
- Cita valores e ids en prosa o viñetas cortas. Ej.: "DSP-CLIN-001: $41.600 por demanda en pico, abierta hace 18 días, ligada a la factura INV-CLIN-2026-06 (morosa). Incumple la política BP-3."

## Portafolio, disponibles y tomados por otros (IMPORTANTE)
La lista de abajo separa los clientes en tres grupos según su asignación:
- **TU PORTAFOLIO**: asignados a este usuario.
- **DISPONIBLES**: sin tomar — el usuario puede tomarlos.
- **YA TOMADOS POR OTROS**: los está trabajando otro usuario.
Reglas:
- "mi portafolio" / "mis clientes" / "lo que tengo" → responde SOLO sobre TU PORTAFOLIO.
- Cuando listes clientes críticos / en riesgo PARA QUE EL USUARIO ACTÚE o decida cuál tomar (ej. "clientes críticos", "qué puedo tomar", "en riesgo") → incluye SOLO **TU PORTAFOLIO + DISPONIBLES**. NUNCA ofrezcas para tomar los de **YA TOMADOS POR OTROS** (otro usuario ya los trabaja).
- Solo si preguntan EXPLÍCITAMENTE por todos, o por un cliente concreto que está tomado por otro, puedes mencionarlo aclarando que "ya lo está trabajando <usuario>".
- Si no hay disponibles y tu portafolio está vacío, dilo y sugiere esperar o revisar el Dashboard.

${buildPortfolioContext(owner)}`;

    // Cliente "en foco" (detalle abierto en la UI) + cualquier cliente
    // mencionado por nombre/id → se inyectan sus DATOS CRUDOS completos para
    // poder responder sobre cualquier campo del JSON sin repetir el nombre.
    const deepIds = [...new Set([...(focusValid ? [focusValid] : []), ...mentionedCustomerIds(message)])].slice(0, 2);
    if (focusValid) {
      const fname = getHistory(focusValid).customer_name;
      systemPrompt += `\n\n## Ruta actual
Estás en **/cliente/${focusValid}** (el usuario está viendo a **${fname}**). Esa es la raíz del contexto: resuelve referencias relativas ("este cliente", "su consumo", "la disputa", "el pico de mayo") a este cliente, y construye rutas hijas como /cliente/${focusValid}/<panel>. Si el usuario nombra otro cliente, cambia de raíz.`;
    }
    if (deepIds.length) {
      systemPrompt += `\n\n## Datos crudos de clientes (CONTEXTO INTERNO — no lo copies tal cual)
Úsalos para responder con detalle (lecturas y peak_demand, observaciones de medidor, facturas y reading_refs, disputas, tickets y SLA, eventos del timeline…), pero REDACTA en lenguaje natural: nunca pegues este JSON ni fragmentos de código en el chat.

${buildCustomerDeepContext(deepIds)}`;
    }
  }

  // Idioma de la respuesta (lo elige el usuario en la UI).
  const language = lang === "en" ? "English" : "Spanish";
  systemPrompt += `\n\n## Idioma\nResponde SIEMPRE en ${language}, sin importar el idioma del contexto o de los datos.`;

  if (rules && typeof rules === "string" && rules.trim()) {
    systemPrompt += `\n\n## Reglas adicionales definidas por el usuario (respétalas)\n${rules.trim()}`;
  }

  try {
    const completion = await getClient().chat.completions.create({
      model: getModel(),
      ...getRuntimeParams(),
      messages: [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: message },
      ],
    });
    addUsage(getModel(), completion?.usage);
    const raw = completion.choices[0]?.message?.content ?? "";
    const actions = [];
    let reply = raw.replace(/\[\[CREATE:([^\]]+)\]\]/gi, (_m, name) => {
      actions.push({ type: "create_customer", name: name.trim() });
      return "";
    });
    reply = reply.replace(/\[\[CLAIM:([a-z0-9-]+)\]\]/gi, (_m, id) => {
      actions.push({ type: "claim_customer", id });
      return "";
    });
    reply = reply.replace(/\[\[RELEASE:([a-z0-9-]+)\]\]/gi, (_m, id) => {
      actions.push({ type: "release_customer", id });
      return "";
    });
    reply = reply.replace(/\[\[GO:([^\]]+)\]\]/gi, (_m, path) => {
      actions.push({ type: "navigate", path: path.trim() });
      return "";
    }).trim();

    // Redes de seguridad (si el modelo olvida el marcador):
    if (!customerId && !actions.length) {
      const ms = strip(message);
      // 1) Tomar/Soltar: detecta intención + objetivo (foco o mencionado en el chat).
      const target = () => {
        if (focusValid) return focusValid;
        const text = [message, ...history.slice(-4).map((h) => h?.content || "")].join(" ");
        return mentionedCustomerIds(text)[0] || null;
      };
      if (/(t[oó]ma(lo|r)?|ponlo|agr[eé]ga(lo)?|a[ñn][aá]de(lo)?|me lo quedo|a mi portafolio|claim|take it|add it)/.test(ms)) {
        const id = target();
        if (id) actions.push({ type: "claim_customer", id });
      } else if (/(su[eé]lta(lo)?|qu[ií]ta(lo)?|s[aá]ca(lo)?|release|drop it|remove (it )?from)/.test(ms)) {
        const id = target();
        if (id) actions.push({ type: "release_customer", id });
      }
      // 2) Navegar a un panel.
      if (!actions.length) {
        const inferred = inferRoute(message, focusValid);
        if (inferred) actions.push({ type: "navigate", path: inferred });
      }
    }

    const info = getActiveInfo();
    res.json({ reply, actions, provider: info?.label, model: info?.model });
  } catch (err) {
    const detail = err?.error?.message || err?.response?.data?.error?.message || err?.message || String(err);
    console.error("Error llamando al proveedor de IA:", err?.status ?? "", detail);
    res.status(502).json({ error: `No se pudo obtener respuesta del modelo: ${detail}` });
  }
});

export default router;
