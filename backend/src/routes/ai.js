import { Router } from "express";
import { getClient, getModel, getActiveInfo } from "../lib/providers.js";
import { buildCustomerScopedPrompt, PORTFOLIO_PROMPT, buildPortfolioContext } from "../lib/skills/customerScopedQa.js";

const router = Router();

router.post("/chat", async (req, res) => {
  const { message, history = [], customerId, rules } = req.body ?? {};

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

## UI ACTIONS (important)
You can open windows in the app. When the user asks to SEE / SHOW / OPEN something, emit ONE action marker at the very START of your reply, then a SHORT executive reply (one line, e.g. "Listo, ahí los tienes 👇"). Do NOT paste long lists in the chat when you open a window.
Markers:
- [[OPEN:clientes]] — open the list of clients at risk.
- [[OPEN:detalle:<id>]] — open a customer's detail (use the id from the list).
- [[OPEN:chat:<id>]] — open a customer's dedicated chat.
Examples:
- User: "muéstrame los clientes en riesgo" → "[[OPEN:clientes]] Listo, abrí la lista 👇 (2 requieren atención: ABC crítico, Northwind en alerta)."
- User: "ábreme ABC" → "[[OPEN:detalle:abc-manufacturing]] Aquí tienes a ABC Manufacturing 👇"
Only use markers when the user wants to open/see something. For analysis questions, answer normally (concise).

## Clientes del portfolio
${buildPortfolioContext()}`;
  }

  if (rules && typeof rules === "string" && rules.trim()) {
    systemPrompt += `\n\n## Reglas adicionales definidas por el usuario (respétalas)\n${rules.trim()}`;
  }

  try {
    const completion = await getClient().chat.completions.create({
      model: getModel(),
      messages: [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: message },
      ],
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const actions = [];
    const reply = raw.replace(/\[\[OPEN:([a-z]+)(?::([a-z0-9-]+))?\]\]/gi, (_m, target, id) => {
      actions.push({ type: "open_window", target: target.toLowerCase(), id: id || undefined });
      return "";
    }).trim();
    const info = getActiveInfo();
    res.json({ reply, actions, provider: info?.label, model: info?.model });
  } catch (err) {
    const detail = err?.error?.message || err?.response?.data?.error?.message || err?.message || String(err);
    console.error("Error llamando al proveedor de IA:", err?.status ?? "", detail);
    res.status(502).json({ error: `No se pudo obtener respuesta del modelo: ${detail}` });
  }
});

export default router;
