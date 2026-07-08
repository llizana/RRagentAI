import { useEffect, useRef, useState } from "react";
import { getCustomers, chat, claimCustomer, releaseCustomer } from "../api.js";
import { navigate } from "./routes.js";
import Markdown from "./Markdown.jsx";
import BubuAvatar from "../components/BubuAvatar.jsx";
import { useLang } from "../i18n.jsx";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const IDLE_MS = 15000;

export default function HomeWindow({ user, avatarVariant, onOpen, onPortfolioChange, activeCustomerId, openPanels = [], active = true, resolveName, resolveId }) {
  const { t, lang } = useLang();
  const [stats, setStats] = useState(null);
  const [topCustomers, setTopCustomers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [pendingCreate, setPendingCreate] = useState(null); // { name } a confirmar
  const [creation, setCreation] = useState(null); // { name, steps:[{label,status}] }
  const [greet, setGreet] = useState({ state: "loading", shown: "" }); // saludo dinámico
  const greetStarted = useRef(false);
  const [asleep, setAsleep] = useState(false);
  const [wakePulse, setWakePulse] = useState(false);
  const logRef = useRef(null);
  const lastMsgRef = useRef(null);
  const idleTimer = useRef(null);
  const pulseTimer = useRef(null);
  const prevAsleep = useRef(false);

  function triggerPulse() {
    setWakePulse(true);
    clearTimeout(pulseTimer.current);
    pulseTimer.current = setTimeout(() => setWakePulse(false), 2800);
  }

  function refreshPortfolio() {
    return getCustomers()
      .then((d) => {
        const cs = d.customers;
        const mine = cs.filter((c) => c.assigned_to === user);
        setStats({
          atencion: mine.filter((c) => c.status !== "Stable").length,
          criticos: mine.filter((c) => c.status === "Critical").length,
          alerta: mine.filter((c) => c.status === "Warning").length,
          renovaciones: mine.filter((c) => (c.days_to_renewal ?? 999) <= 240).length,
          facturacion: mine.filter((c) => (c.signals ?? []).some((s) => s.domain === "Billing")).length,
          total: mine.length,
        });
        const SEV = { high: 3, critical: 3, medium: 2, low: 1 };
        const urgency = (c) => {
          const statusPts = c.status === "Critical" ? 1000 : c.status === "Warning" ? 500 : 0;
          const sigPts = (c.signals ?? []).reduce((s, x) => s + (SEV[x.severity] ?? 1), 0) * 10;
          const renewPts = Math.max(0, 365 - (c.days_to_renewal ?? 365));
          return statusPts + sigPts + renewPts;
        };
        const urgentAll = [...mine]
          .filter((c) => c.status === "Critical" || c.status === "Warning")
          .sort((a, b) => urgency(b) - urgency(a));
        const top3 = urgentAll.slice(0, 3);
        const restClients = urgentAll.slice(3);
        const urgent = [
          ...top3.map((c) => {
            const topSig = (c.signals ?? []).sort((a, b) => (SEV[b.severity] ?? 0) - (SEV[a.severity] ?? 0))[0];
            return `- **${c.customer_name}** (id: ${c.id}) — ${c.status}, renovación en ${c.days_to_renewal ?? "??"} días${topSig ? `, señal principal: ${topSig.message}` : ""}`;
          }),
          ...(restClients.length > 0 ? [`(también en riesgo: ${restClients.map((c) => `**${c.customer_name}** — ${c.status}`).join(", ")})`] : []),
        ];
        setTopCustomers(urgent);
      })
      .catch(() => {});
  }

  useEffect(() => {
    refreshPortfolio();
    triggerPulse();
    return () => clearTimeout(pulseTimer.current);
  }, []);

  useEffect(() => {
    if (prevAsleep.current && !asleep) triggerPulse();
    prevAsleep.current = asleep;
  }, [asleep]);

  useEffect(() => {
    if (!active) {
      clearTimeout(idleTimer.current);
      return;
    }
    function wake() {
      setAsleep(false);
      clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => setAsleep(true), IDLE_MS);
    }
    wake();
    window.addEventListener("mousemove", wake);
    window.addEventListener("keydown", wake);
    window.addEventListener("click", wake);
    return () => {
      clearTimeout(idleTimer.current);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("keydown", wake);
      window.removeEventListener("click", wake);
    };
  }, []);

  useEffect(() => {
    const el = logRef.current;
    if (el) {
      const last = messages[messages.length - 1];
      if (loading || last?.role === "user") {
        // Al enviar / pensar: ir al final para ver tu mensaje y el indicador.
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      } else if (last?.role === "assistant" && lastMsgRef.current) {
        // Al responder: posicionar el INICIO de la respuesta arriba (no el final).
        const offset = lastMsgRef.current.getBoundingClientRect().top - el.getBoundingClientRect().top;
        el.scrollTo({ top: el.scrollTop + offset - 6, behavior: "smooth" });
      }
    }
    const t = setTimeout(updateNav, 450);
    updateNav();
    return () => clearTimeout(t);
  }, [messages, loading]);

  // El heartbeat (revisar portfolio) solo refresca las flechas, NO mueve el chat.
  useEffect(() => { updateNav(); }, [stats]);

  // Mantén visibles la confirmación y el progreso de creación.
  useEffect(() => {
    if (pendingCreate || creation) logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [pendingCreate, creation]);

  const bubu = (loading || greet.state === "loading") ? "thinking" : speaking ? "speaking" : asleep ? "sleeping" : "idle";

  // Saludo inicial: lo GENERA el LLM (variado) y se muestra con efecto de escritura.
  // La frase de identidad ("Soy BUBU, tu copiloto...") queda FIJA — es la marca.
  // Todo lo demás (apertura, qué dato destaca, cómo invita a empezar) varía cada
  // vez: le inyectamos un ángulo al azar para romper la tendencia del modelo a
  // repetir siempre el mismo párrafo.
  useEffect(() => {
    if (greetStarted.current) return;
    if (!stats) return; // esperar datos reales del portafolio
    greetStarted.current = true;
    const fallback = lang === "en" ? `Hi ${user} 👋 Ready when you are.` : `¡Hola, ${user}! 👋 Cuando quieras, empezamos.`;
    const angles = lang === "en"
      ? [
          `Open by name-dropping the riskiest client right away — one concrete detail about them, then the rest.`,
          `Skip pleasantries entirely. Jump straight into what's burning today as if mid-conversation.`,
          `Sound like a colleague who just reviewed the dashboard before ${user} arrived — conversational, slightly urgent.`,
          `Start with a question that challenges ${user} to think about priorities before you list them.`,
          `Lead with the count and what it means for today's workload, then the clients.`,
          `Be direct and brief like a ops standup: what's on fire, who needs attention, what's the play.`,
          `Mention something specific — a metric, a deadline, a pattern — before listing clients.`,
          `Open warm but get to the point fast. One hook sentence, then the situation.`,
        ]
      : [
          `Nombra al cliente más urgente en la primera frase con un detalle concreto — luego el resto.`,
          `Sin saludos de cortesía. Entra directo a lo que está ardiendo hoy como si ya estuviesen conversando.`,
          `Suena como un colega que acaba de revisar el estado antes de que llegara ${user} — natural, algo urgente.`,
          `Empieza con una pregunta que haga pensar a ${user} en prioridades antes de listarlas.`,
          `Arranca con el número y lo que implica para la jornada de hoy, luego los clientes.`,
          `Directo como un standup: qué está en fuego, quién necesita atención, cuál es el movimiento.`,
          `Menciona algo específico — una métrica, una fecha límite, un patrón — antes de listar clientes.`,
          `Cálido pero rápido. Una frase de enganche, luego la situación.`,
        ];
    const angle = angles[Math.floor(Math.random() * angles.length)];
    const portfolioCtx = lang === "en"
      ? `PORTFOLIO SNAPSHOT:\n- ${stats.total ?? 0} clients total | ${stats.criticos} critical | ${stats.alerta} warning | ${stats.renovaciones} renewals coming\nTop 3 priorities (pre-ranked by urgency):\n${topCustomers.length ? topCustomers.join("\n") : "- No urgent clients right now"}`
      : `RESUMEN DEL PORTAFOLIO:\n- ${stats.total ?? 0} clientes en total | ${stats.criticos} críticos | ${stats.alerta} en alerta | ${stats.renovaciones} renovaciones próximas\nTop 3 prioridades (ya ordenadas por urgencia):\n${topCustomers.length ? topCustomers.join("\n") : "- Sin clientes urgentes ahora"}`;

    const instr = lang === "en"
      ? `[GREETING] You are BUBU, an intelligent work copilot. Start with a natural, warm greeting to ${user} — like a coworker who already knows them, not an automated message. Use their name. Vary it every session. Examples: "Good morning, ${user}. Good to see you.", "Hey ${user}, glad you're back.", "Hi ${user}. Hope the day's treating you well." — friendly and professional. Avoid: "How can I help you today?", "I'm BUBU.", "I'm here to assist you.", "As an AI…"

After the greeting, naturally connect to the portfolio status without an abrupt topic change.

${portfolioCtx}

CONTENT (mandatory — always present):
1. Portfolio totals: total clients, how many critical, how many warning. Always.
2. Every client in "Top 3 priorities" by name (**bold**) with one plain-language issue each.
3. If more clients exist beyond top 3, name each one explicitly (**bold**) with their status — never just a count.
4. A concrete closing suggestion: which client to tackle first and why — specific issue, not a generic question.

STYLE: ${angle}

FORMATTING: Use **bold** for client names and - bullet points for lists. No ## headers. No [[GO:]] markers. No emojis. No raw field names.
If portfolio is EMPTY: skip the list, invite ${user} to claim an available client.`
      : `[SALUDO] Eres BUBU, un copiloto de trabajo inteligente. Comienza con un saludo natural y cálido a ${user} — como un compañero de trabajo que ya lo conoce, no un mensaje automático. Usa su nombre. Varíalo en cada sesión. Ejemplos: "Buenos días, ${user}. Me alegra verte.", "Hola, ${user}. Qué gusto tenerte de vuelta.", "¿Qué tal, ${user}? Espero que todo vaya bien." — cercano y profesional. Evita: "¿En qué puedo ayudarte hoy?", "Soy BUBU.", "Estoy aquí para asistirte.", "Como IA…", "¿Cómo estás?" (a menos que fluya natural).

Después del saludo, conecta de forma natural con el estado del portafolio, sin cambiar de tema abruptamente.

${portfolioCtx}

CONTENIDO (obligatorio — siempre presente):
1. Totales del portafolio: cuántos clientes en total, cuántos críticos, cuántos en alerta. Siempre. Sin excepción.
2. Cada cliente del "Top 3 prioridades" por nombre (**negrita**) con un problema clave en lenguaje simple.
3. Si hay más clientes fuera del top 3, nómbralos explícitamente (**negrita**) con su estado — nunca solo el conteo.
4. Cierre con sugerencia concreta: qué cliente atacar primero y por qué — problema específico, no pregunta genérica.

ESTILO: ${angle}

FORMATO: Usa **negrita** para nombres de clientes y viñetas (- ) para listas. Prohibido: encabezados (##), marcadores [[GO:]], emojis, nombres de campos técnicos.
Si el portafolio está VACÍO: no listes nada, invita a ${user} a tomar un cliente disponible.`;
    (async () => {
      let full = fallback;
      try { const { reply } = await chat(instr, [], undefined, null, lang, user); if (reply && reply.trim()) full = reply.trim(); } catch { /* usa fallback */ }
      setGreet({ state: "typing", shown: "" });
      setSpeaking(true);
      let i = 0;
      const step = () => {
        i += 2;
        const done = i >= full.length;
        setGreet({ state: done ? "done" : "typing", shown: full.slice(0, i) });
        if (!done) setTimeout(step, 18);
        else setSpeaking(false);
      };
      setTimeout(step, 150);
    })();
  }, [stats, topCustomers]); // dispara cuando llegan los datos del portafolio

  const [canUp, setCanUp] = useState(false);
  const [canDown, setCanDown] = useState(false);
  function updateNav() {
    const el = logRef.current;
    if (!el) return;
    setCanUp(el.scrollTop > 4);
    setCanDown(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  }
  const scrollConv = (delta) => logRef.current?.scrollBy({ top: delta, behavior: "smooth" });

  async function send(e, text) {
    e?.preventDefault?.();
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    const history = [
      // El saludo inicial se muestra en su propio bloque (no en `messages`), pero
      // debe ir incluido en el historial para que BUBU recuerde lo que ya dijo.
      ...(greet.state === "done" && greet.shown ? [{ role: "assistant", content: greet.shown }] : []),
      ...messages.map(({ role, content }) => ({ role, content })),
    ];
    setMessages((p) => [...p, { role: "user", content: msg }]);
    setInput("");
    setLoading(true);
    try {
      // Portfolio (sin customerId), pero con el cliente en foco como contexto
      // para resolver referencias sin tener que nombrarlo.
      const { reply, provider, model, actions } = await chat(msg, history, undefined, activeCustomerId, lang, user, openPanels);
      setMessages((p) => [...p, { role: "assistant", content: reply, provider, model }]);
      setSpeaking(true);
      setTimeout(() => setSpeaking(false), 3000);
      // Ejecuta acciones de la IA (navegar por rutas / generar cliente mock)
      (actions ?? []).forEach(async (a) => {
        if (a.type === "navigate" && a.path) {
          // Wrapper que canonicaliza el ID antes de abrir (el modelo genera IDs en minúsculas)
          const openCanonical = (type, props = {}, key) => {
            if (type === "detalle" && props?.id && resolveId) {
              const cid = resolveId(props.id);
              onOpen(type, { ...props, id: cid }, key ? key.replace(props.id, cid) : key);
            } else {
              onOpen(type, props, key);
            }
          };
          navigate(a.path, openCanonical, resolveName);
        } else if (a.type === "claim_customer" && a.id) {
          try { await claimCustomer(a.id, user); onPortfolioChange?.(); }
          catch (e) { setMessages((p) => [...p, { role: "assistant", content: `No pude tomarlo: ${e.message}` }]); }
        } else if (a.type === "release_customer" && a.id) {
          try { await releaseCustomer(a.id); onPortfolioChange?.(); }
          catch { /* noop */ }
        } else if (a.type === "create_customer" && a.name) {
          // No se crea de inmediato: se propone y se espera confirmación.
          setPendingCreate({ name: a.name });
        }
      });
    } catch (err) {
      setMessages((p) => [...p, { role: "assistant", content: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  // Creación del expediente via SSE: cada paso del pipeline emite un evento real.
  async function runCreation(name) {
    setPendingCreate(null);

    const STEPS = [
      { key: "raw_data", label: t("create.step1") },
      { key: "health",   label: t("create.step.health") },
      { key: "ai",       label: t("create.step2") },
      { key: "present",  label: t("create.step3") },
    ];
    setCreation({ name, steps: STEPS.map((s, i) => ({ ...s, status: i === 0 ? "running" : "pending" })) });

    const setStep = (key, status, cause) =>
      setCreation((c) => c ? { ...c, steps: c.steps.map((s) => s.key === key ? { ...s, status, cause } : s) } : c);

    let customerId = null;
    let aiComplete = false;
    let fatalError = null;

    try {
      const res = await fetch("/api/customers/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, owner: user, lang }),
      });

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop(); // guarda línea incompleta
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          let evt;
          try { evt = JSON.parse(line.slice(6)); } catch { continue; }

          if (evt.event === "step") {
            setStep(evt.step, evt.status === "working" ? "running" : evt.status, evt.cause);
            // Activa el siguiente paso cuando el actual termina (done o error no-fatal)
            if (evt.status === "done" || evt.status === "error") {
              const next = { raw_data: "health", health: "ai", ai: "present" }[evt.step];
              if (next) setStep(next, "running");
            }
          } else if (evt.event === "error") {
            // Error fatal: marca el paso y detiene
            setStep(evt.step, "error", evt.cause);
            fatalError = { step: evt.step, cause: evt.cause };
          } else if (evt.event === "complete") {
            customerId = evt.id;
            aiComplete = evt.aiComplete;
          }
        }
      }
    } catch (err) {
      fatalError = { step: "raw_data", cause: err.message };
    }

    if (fatalError) {
      setMessages((p) => [...p, {
        role: "assistant",
        content: t("create.error", { name, step: t(`create.step.${fatalError.step}`), cause: fatalError.cause }),
      }]);
      setTimeout(() => setCreation(null), 3000);
      return;
    }

    // Abre la ventana de detalle
    setStep("present", "running");
    await refreshPortfolio();
    onPortfolioChange?.();
    onOpen("detalle", { id: customerId, title: name }, `detalle:${customerId}`);
    setStep("present", "done");

    setMessages((p) => [...p, {
      role: "assistant",
      content: aiComplete ? t("create.done", { name }) : t("create.done_no_ai", { name }),
    }]);
    setTimeout(() => setCreation(null), 1400);
  }

  return (
    <div className="homew">
      <div className="homew-chathead">
        <BubuAvatar state={bubu} size={92} alive={wakePulse} variant={avatarVariant} />
      </div>

      <div className="bubu-status" />

      <div className="homew-conv-wrap">
        <button className="conv-nav up" disabled={!canUp} onClick={() => scrollConv(-220)} title={t("home.scroll_up")} aria-label={t("home.scroll_up")}>
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10l4-4 4 4" /></svg>
        </button>
        <div className="homew-conv" ref={logRef} onScroll={updateNav}>
        {/* Saludo de BUBU: generado por el LLM y mostrado con efecto de escritura */}
        {greet.state === "loading" ? (
          <div className="msg assistant">
            <div className="bubble assistant typing"><span className="typing-dots"><span /><span /><span /></span></div>
          </div>
        ) : (
          <div className="msg assistant">
            <div className="bubble assistant">
              <Markdown text={greet.shown} />
              {greet.state === "typing" && <span className="type-caret" />}
            </div>
            {greet.state === "done" && messages.length === 0 && (
              <div className="hw-chips">
                <button onClick={() => onOpen("clientes")}>{t("home.chip.atrisk")}</button>
                <button onClick={() => send(null, t("home.q.critical"))}>{t("home.chip.critical")}</button>
              </div>
            )}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} ref={i === messages.length - 1 ? lastMsgRef : null} className={`msg ${m.role}`}>
            <div className={`bubble ${m.role}`}>{m.role === "assistant" ? <Markdown text={m.content} /> : m.content}</div>
            {m.role === "assistant" && m.model && <div className="msg-meta">vía {m.provider} · {m.model}</div>}
          </div>
        ))}
        {loading && <div className="msg assistant"><div className="bubble assistant typing"><span className="typing-dots"><span /><span /><span /></span></div></div>}

        {pendingCreate && (
          <div className="bubu-confirm">
            <span>{t("create.confirm", { name: pendingCreate.name })}</span>
            <div className="bubu-confirm-btns">
              <button className="primary sm" onClick={() => runCreation(pendingCreate.name)}>{t("create.yes")}</button>
              <button className="ghost-btn" onClick={() => { const n = pendingCreate.name; setPendingCreate(null); setMessages((p) => [...p, { role: "assistant", content: t("create.declined", { name: n }) }]); }}>{t("create.no")}</button>
            </div>
          </div>
        )}

        {creation && (
          <div className="bubu-progress">
            <div className="bubu-progress-h"><span className="bubu-task-spin" /> {t("create.title", { name: creation.name })}</div>
            <ul>
              {creation.steps.map((s, i) => (
                <li key={i} className={`st-${s.status}`}>
                  {s.status === "running"
                    ? <span className="bubu-task-spin" />
                    : <span className="st-ic">
                        {s.status === "done" ? "✓" : s.status === "error" ? "✕" : "○"}
                      </span>}
                  <span className="st-label">{s.label}</span>
                  {s.status === "error" && s.cause && (
                    <span className="st-cause">{s.cause}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        </div>
        <button className="conv-nav down" disabled={!canDown} onClick={() => scrollConv(220)} title={t("home.scroll_down")} aria-label={t("home.scroll_down")}>
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6l4 4 4-4" /></svg>
        </button>
      </div>

      <form className="homew-chat" onSubmit={send}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("home.input")} />
        <button type="submit" disabled={loading} aria-label={t("nav.chat")}>
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
        </button>
      </form>
    </div>
  );
}
