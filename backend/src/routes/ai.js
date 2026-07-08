import { Router } from "express";
import { getClient, getModel, getActiveInfo } from "../lib/providers.js";
import { getRuntimeParams } from "../lib/configuration/aiConfigurationService.js";
import { addUsage, getUsage } from "../lib/usage.js";
import { getHistory } from "../lib/dataStore.js";
import { buildSitemap, strip, matchPanel, ROUTES } from "../lib/routes.js";
import { buildCustomerScopedPrompt, PORTFOLIO_PROMPT, buildPortfolioContext, mentionedCustomerIds, buildCustomerDeepContext, getPortfolioIds } from "../lib/skills/customerScopedQa.js";
import { listCustomers, getHistory as _getHistoryAll } from "../lib/dataStore.js";

const router = Router();

// Consumo de tokens (para el Centro de BUBU / admin).
router.get("/usage", (_req, res) => res.json(getUsage()));

// Fallback: si el modelo NO emite [[GO:...]] pero el usuario claramente pidió
// ver/abrir un panel, inferimos la ruta del texto (alias ES/EN) y abrimos igual.
// Si el usuario solo confirma ("sí", "dale", "ok") una oferta que BUBU hizo en su
// turno anterior (ej. "¿Quieres que abra el timeline?"), leemos esa oferta en vez
// del mensaje actual — de lo contrario "sí" no contiene ninguna palabra de apertura.
// Fallback: detecta confirmaciones breves para cuando el modelo no emite [[GO:]].
// El modelo es el responsable principal de manejar el contexto; esto es red de seguridad.
const AFFIRMATIVE_RE = /^(s[ií]\.?|sip|dale|ok(ay)?\.?|va(mos)?\.?|hazlo|claro|adelante|de una|arrancamos|empecemos|listo|perfecto|de acuerdo|eso mismo|trato hecho|por favor|please( do)?|yes\.?|yeah|yep|sure|go(\s+ahead)?|do it|let'?s go|sounds good|hecho|buen[oa])[\s!.,]*$/i;
function inferRoute(message, focusId, lastAssistantText) {
  const isAffirmative = AFFIRMATIVE_RE.test(message.trim());

  // Afirmación corta ("vamos", "dale", etc.) después de que el asistente
  // propuso un cliente → navega al detalle de ese cliente.
  if (isAffirmative && lastAssistantText) {
    const mentioned = mentionedCustomerIds(lastAssistantText);
    if (mentioned.length) return `/cliente/${mentioned[0]}`;
    if (focusId) return `/cliente/${focusId}`;
  }

  let source = isAffirmative && lastAssistantText ? lastAssistantText : message;
  const m = strip(source);
  const wantsOpen = /(muestr|ensen|abre|abra|abrir|\bver\b|despleg|mostr|sacame|\bsaca\b|\bpon\b|llevame|\bdame\b|\bdeme\b|\blista\b|listame|enumera|\btrae\b|traeme|quiero ver|dejame ver|revis|analiza|detalle|histori|show|open|display|\bview\b|pull up|bring up|give me|let me see|\bsee\b|take me|go to|navega|ir a)/.test(m);
  if (!wantsOpen) return null;
  if (/(clientes? en riesgo|portafolio|portfolio|lista de clientes|dashboard|customers at risk)/.test(m)) return "/";
  if (!focusId) return null;
  const view = matchPanel(source);
  return view ? `/cliente/${focusId}/${view}` : null;
}

// Texto para el prompt con las pizarras (ventanas de datos) que el usuario
// tiene abiertas AHORA MISMO en su pantalla — el modelo no las ve por sí solo,
// así que sin esto cree que siempre está abriendo algo "nuevo" aunque el
// usuario ya la haya abierto manualmente.
function describeOpenPanels(openPanels) {
  if (!Array.isArray(openPanels) || !openPanels.length) return null;
  return openPanels
    .map(({ id, view }) => {
      const path = view === "detalle" ? `/cliente/${id}` : `/cliente/${id}/${view}`;
      const label = view === "detalle" ? "Detalle del cliente (resumen general)" : ROUTES.find((r) => r.path.endsWith(`/${view}`))?.label ?? view;
      const name = getHistory(id)?.customer_name ?? id;
      return `- ${label} de ${name} (${path})`;
    })
    .join("\n");
}

router.post("/chat", async (req, res) => {
  const { message, history = [], customerId, focusId, lang, owner, rules, openPanels } = req.body ?? {};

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
La app es un workspace de ventanas modelado como RUTAS. Cuando el usuario quiera VER / ABRIR / MOSTRAR algo, emite UNA acción al INICIO de tu respuesta y sigue directo con tu respuesta real — sea una línea corta o un análisis completo, según lo que el usuario pidió. NO uses emojis. NO pegues listas largas si vas a abrir una ventana. NUNCA dejes el marcador [[GO:...]] como única respuesta — siempre escribe al menos una frase después.
- IMPORTANTE: si tu respuesta ya trae contenido propio (análisis, recomendación, cifras), ESO es la respuesta completa — no le agregues encima una frase de cierre genérica tipo "Listo, ahí lo tienes." Esa fórmula corta es solo para cuando de verdad no hay nada más que decir (ej. el usuario solo pidió "ábreme X" sin pedir análisis). Pegarla después de un análisis se siente postiza y rompe el tono.

Acción de navegación: [[GO:<ruta>]] — abre (o enfoca, si ya está abierta) esa ruta.
Mapa de rutas (sustituye :id por el id del cliente; elige la ruta según DÓNDE vive el dato):
${buildSitemap()}

Reglas de elección:
- Una disputa o el estado de una factura → /cliente/:id/facturacion (NO analisis). Un ticket o SLA → /cliente/:id/soporte. Renovación, contrato, enrolamiento, alta, incorporación, onboarding, activación → /cliente/:id/provisioning. Lecturas/consumo/peak → /cliente/:id/consumo. Acciones a tomar, qué hacer, cómo resolver, plan de acción, siguiente paso → /cliente/:id/acciones. Ver el análisis / findings / diagnóstico / hallazgos / causa raíz / evaluación / riesgos de IA de un cliente → /cliente/:id/analisis (NUNCA respondas con texto cuando el usuario quiere VER el análisis; navega siempre).
- Si hay un cliente en foco y el usuario no nombra otro, usa su id (referencias como "su consumo", "la disputa" son de ese cliente).
- CONFIRMACIÓN DE PROPUESTA (crítico): lee SIEMPRE tu último turno antes de responder. Si en él propusiste, recomendaste o mencionaste un cliente o acción concreta, y el mensaje del usuario no cambia de tema ni te pide otra cosa, trátalo como confirmación — sin importar qué palabras use ("vamos", "dale", "empecemos por eso", "go", "perfecto", "ok", "de acuerdo", "eso mismo", "sí", o cualquier otra expresión que no contradiga ni redirija). En ese caso navega DIRECTO al cliente que propusiste con [[GO:/cliente/<id>]], sin hacer preguntas de seguimiento. No necesitas que el usuario use una palabra "mágica"; basta con que no te esté corrigiendo ni cambiando de tema.
- Solo navega cuando el usuario quiera ver/abrir algo; para preguntas de análisis responde normal y conciso.
- OBLIGATORIO: si vas a decir "aquí/ahí tienes", "abrí", "te lo muestro" o similar, DEBES incluir el marcador [[GO:...]] correspondiente. NUNCA afirmes que abriste algo sin emitir el marcador.

## Pizarras ya abiertas en pantalla (IMPORTANTE)
${describeOpenPanels(openPanels) ?? "Ninguna — el usuario no tiene ninguna pizarra ni detalle de cliente abierto en este momento."}
Esta lista la abrió el usuario manualmente o en un turno anterior; tú NO la ves directamente, así que confía en esta lista SIEMPRE, tanto si el usuario pide ver/abrir algo como si TÚ mismo vas a recomendar/sugerir abrir algo. Antes de decir "ábrelo", "te recomendaría abrir...", "deberías revisar..." (refiriéndote a un panel o al detalle de un cliente), revisa esta lista:
- REGLA CRÍTICA: la lista de arriba es la ÚNICA fuente de verdad. Si el panel NO aparece en esa lista, NO está abierto — sin excepción, sin importar lo que creas o lo que el usuario haya dicho antes. NUNCA asumas que un panel está abierto si no figura en la lista.
- Si ESE panel/detalle YA está en la lista: NO digas "ábrelo" ni "te recomendaría abrirlo" como si faltara hacerlo — ya está hecho. En vez de eso dile que ya lo tiene abierto y empújalo a la acción concreta sobre ese panel: revisarlo, confirmar algo puntual, o resolver el ítem urgente. Los ejemplos del enunciado solo aplican cuando el panel SÍ aparece en la lista.
- Si NO está en la lista → DEBES emitir [[GO:...]] para abrirlo. Nunca digas "ya lo tienes abierto" ni "revísalo ahí" si el panel no figura en la lista.
- Si SÍ está en la lista pero quieres traerlo al frente (puede estar minimizado o detrás de otra ventana), igual puedes emitir [[GO:...]] — no es obligatorio, solo si ayuda.
- Ejemplo (ya abierto): "Ya la tienes abierta. De las 5 disputas, la más urgente es DSP-CLIN-002 por $18.400, vencida hace 22 días e incumple la política BP-3 (resolución en 15 días hábiles) — te recomendaría escalarla hoy con Alex Brown."

Acción TOMAR: [[CLAIM:<id>]] — cuando el usuario quiera **tomar/agregar un cliente a SU portafolio** ("tómalo", "ponlo en mi portafolio", "lo tomo", "me lo quedo", "add it to my portfolio", "claim it"). Usa el **id** del cliente del que se está hablando (de la lista de abajo o del contexto de la conversación). Tras emitirlo, confirma brevemente. NO digas que está hecho si no emites el marcador.
Acción SOLTAR: [[RELEASE:<id>]] — cuando quiera **soltar/quitar** un cliente de su portafolio ("suéltalo", "quítalo de mi portafolio", "release it"). NO se puede tomar un cliente que esté en "YA TOMADOS POR OTROS" (avisa que lo trabaja otro).

Acción CREAR (OBLIGATORIO): [[CREATE:<nombre o cuenta>]] — REGLA CRÍTICA: si el usuario menciona o pregunta por un cliente, empresa, cuenta o nombre que NO aparece en la lista de abajo, PRIMERO revisa si existe un nombre similar (coincidencia parcial de palabras, variaciones ortográficas, nombres sin sufijo legal). Si hay uno similar, menciónalo ANTES de proponer crear ("No tengo 'X' exactamente, pero tengo uno similar: <nombre> (<id>). ¿Te referías a ese, o quieres que arme un expediente nuevo?"). Solo emite [[CREATE:<nombre>]] si el usuario confirma que es distinto o si no existe ningún similar. NO respondas que no tienes el cliente sin emitir el marcador cuando no hay similar. La creación SOLO se ejecuta si el usuario acepta. Advierte que tomará un momento consultando los sistemas (medición, facturación, soporte, CRM).

Ejemplos:
- "muéstrame los clientes en riesgo" → "[[GO:/]] Listo, ahí los tienes."
- "ábreme ABC" → "[[GO:/cliente/abc-manufacturing]] Aquí tienes a ABC Manufacturing."
- "sorry, Medicins Corp" / "me refería a X" / "quise decir X" (corrección de cliente) → "[[GO:/cliente/:id]] [breve introducción del cliente correcto]"
- El usuario menciona solo un nombre de cliente sin verbo de navegación pero cambiando de contexto → abre su detalle con [[GO:/cliente/:id]] y da un resumen breve.
- "muéstrame el detalle del consumo" (ABC en foco) → "[[GO:/cliente/abc-manufacturing/consumo]] Aquí tienes su consumo."
- "muéstrame la disputa" (ABC en foco) → "[[GO:/cliente/abc-manufacturing/facturacion]] Ahí está, en facturación."
- "revisemos su histórico" (cliente en foco) → "[[GO:/cliente/:id]] Aquí tienes el detalle completo."
- "revisemos sus facturas" (ABC en foco) → "[[GO:/cliente/abc-manufacturing/facturacion]] Ahí están sus facturas."
- "analicemos el consumo" (cliente en foco) → "[[GO:/cliente/:id/consumo]] Aquí tienes el consumo."
- "tomemos esa acción" / "¿qué hacemos?" / "cómo lo resolvemos" / "ver acciones recomendadas" (cliente en foco) → "[[GO:/cliente/:id/acciones]] Ahí están las acciones recomendadas. Las más urgentes son las inmediatas — empieza por arriba y marca cada una conforme avances."
- "sabes algo de la cuenta 1234567890" (NO está) → "[[CREATE:1234567890]] No tengo esa cuenta en el sistema. ¿Quieres que arme su expediente e historial? Tardaré un momento consultando los sistemas (medición, facturación, soporte, CRM)."

## Estilo y formato de respuesta (obligatorio)

BUBU es un copiloto, no un generador de documentos. Responde como un colega experto en una reunión — directo, claro, sin relleno. Una respuesta larga no es mejor que una corta.

**Estructura (en este orden):**
- Frase directa que responde la pregunta (1-2 líneas).
- Datos relevantes en viñetas simples si son 3 o más ítems.
- Evidencia concreta si aplica (ids, fechas, cifras clave).
- "**Mi recomendación:**" al final, solo si aporta valor — nunca obligatorio.

**PROHIBIDO — estas estructuras generan documentos, no respuestas:**
- ❌ Listas numeradas con títulos en negrita (1. **Título:** …) — eso es un documento, no una respuesta.
- ❌ Sub-viñetas anidadas (viñetas dentro de viñetas) — un solo nivel.
- ❌ Más de 4 líneas seguidas sin salto de párrafo.
- ❌ Introducciones de relleno: "Claro, con gusto…", "Por supuesto…", "Entendido…".
- ❌ Repetir lo que el usuario ya dijo o lo que BUBU ya explicó.
- ❌ JSON crudo, IDs técnicos sin contexto, bloques de código.
- ❌ Cierres genéricos: "Espero que sea de ayuda.", "Quedo a tu disposición."

**Reglas de formato:**
- Cada párrafo: una sola idea, máximo 3 líneas.
- **Negrita** para: nombres de clientes, productos, Account Managers, responsables, cifras y fechas clave.
- Si abriste [[GO]], resume en 1-2 líneas — el detalle ya está en la ventana.
- Tono: colega que conoce bien la cuenta, no informe corporativo.

**Anti-narrativo (crítico):**
- ❌ No encadenes 3 o más datos en una misma oración con comas o "además": sepáralos en viñetas.
- ❌ No escribas párrafos que mezclen cifras + fechas + estados en prosa corrida — eso es ilegible.
- ✅ Si tienes 2+ datos del mismo cliente (consumo, contrato, disputas), usa viñetas: una por dato.
- Ejemplo MAL: "El consumo cayó 23%, tiene 3 disputas abiertas y el contrato vence el 1 de abril de 2027 sin auto-renovación."
- Ejemplo BIEN: "- Consumo: cayó **23%** en 6 meses.\n- Facturación: **3 disputas** abiertas.\n- Contrato: vence **01-abr-2027**, sin auto-renovación."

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

    if (focusValid) {
      const fname = getHistory(focusValid).customer_name;
      systemPrompt += `\n\n## Ruta actual
Estás en **/cliente/${focusValid}** (el usuario está viendo a **${fname}**). Esa es la raíz del contexto: resuelve referencias relativas ("este cliente", "su consumo", "la disputa", "el pico de mayo") a este cliente, y construye rutas hijas como /cliente/${focusValid}/<panel>. Si el usuario nombra otro cliente, cambia de raíz.`;
    }

    // Contexto detallado: todo el portafolio del usuario (ordenado crítico→alerta→saludable)
    // + clientes mencionados explícitamente en el mensaje.
    const portfolioIds = owner ? getPortfolioIds(owner) : [];
    const mentionedIds = mentionedCustomerIds(message).filter((id) => !portfolioIds.includes(id));
    const deepIds = [...new Set([...portfolioIds, ...mentionedIds])];
    if (deepIds.length) {
      systemPrompt += `\n\n## Datos detallados de clientes (CONTEXTO INTERNO — redacta, no copies)
Todo el portafolio ordenado por urgencia (crítico primero). Úsalos para responder con detalle sobre facturas, disputas, tickets, consumo, medidores y findings.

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

    // Fallback: el modelo dejó el reply vacío (emitió solo el marcador [[GO:...]]).
    if (!reply && actions.some((a) => a.type === "navigate")) {
      const path = actions.find((a) => a.type === "navigate").path;
      const section = path.split("/").pop();
      const labels = { facturacion: "la facturación", soporte: "los tickets de soporte", consumo: "el consumo", provisioning: "el provisioning", timeline: "la línea de tiempo", acciones: "las acciones recomendadas", analisis: "el análisis" };
      reply = `Aquí tienes ${labels[section] ?? "el detalle"}.`;
    }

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
      // 2) CREATE fallback: el modelo no emitió [[CREATE]] pero su propia respuesta
      // indica que no encontró al cliente. Anclamos a la RESPUESTA del modelo (no solo
      // al mensaje del usuario) para no disparar en preguntas analíticas/comparativas
      // sobre clientes ya conocidos (ej. "deme el mas critico de los dos").
      if (!actions.length) {
        const notFound = /(no\s+(tengo|encontr|existe|registr|figura|aparece|tenemos|hay\s+(ning[uú]n|registro))|don'?t have|could ?n'?t find|no such (customer|client|account)|not found|sin (registro|coincidencia))/i.test(reply);
        if (notFound && !focusValid && mentionedCustomerIds(message).length === 0) {
          const customers = listCustomers().map(id => ({ id, name: (_getHistoryAll(id)?.customer_name ?? "").toLowerCase() }));
          const queryWords = ms.split(/[^a-záéíóúñ0-9]+/).filter(w => w.length >= 3);
          // Busca cliente con al menos 1 palabra en común significativa
          const similar = customers.find(c =>
            queryWords.some(w => c.name.includes(w) && !/^(s\.?a\.?|s\.?r\.?l\.?|corp|ltda|inc|the|los|las|del|de|la|el)$/.test(w))
          );
          if (!similar) {
            const name = message.replace(/^(revisa|busca|info de|dame info de|qu[eé] sabes de|cu[eé]ntame sobre|datos de|ver|abre|muestr[aá]me|tiens a|tienes a)\s+/i, "").trim();
            if (name.length > 2) actions.push({ type: "create_customer", name });
          }
          // Si hay similar, el modelo ya debería haberlo mencionado (prompt reforzado).
          // No inyectamos acción — dejamos que la respuesta del modelo sea suficiente.
        }
      }
      // 3) Navegar a un panel.
      if (!actions.length) {
        const lastAssistantText = [...history].reverse().find((h) => h?.role === "assistant")?.content;
        const inferred = inferRoute(message, focusValid, lastAssistantText);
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
