import { useEffect, useRef, useState } from "react";
import { getCustomers, chat, createMockCustomer, getAnalysis, claimCustomer, releaseCustomer } from "../api.js";
import { navigate } from "./routes.js";
import { logPoolActivity } from "../poolFeed.js";
import Markdown from "./Markdown.jsx";
import BubuAvatar from "../components/BubuAvatar.jsx";
import { useLang } from "../i18n.jsx";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fmtTime = (t) => new Date(t).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });

/** Icono de log/actividad (líneas con viñetas). */
function LogIcon() {
  return (
    <svg className="log-svg" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5.5 4.2h7M5.5 8h7M5.5 11.8h7" />
      <circle cx="3" cy="4.2" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="3" cy="8" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="3" cy="11.8" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Icono del trace: reloj (historial) para tareas, documento para expedientes. */
function TraceIcon({ kind }) {
  if (kind === "create") {
    return (
      <svg className="trace-svg" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 1.7H4.5A1.5 1.5 0 0 0 3 3.2v9.6a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5V5.7L9 1.7Z" />
        <path d="M9 1.7v4h4" />
      </svg>
    );
  }
  return (
    <svg className="trace-svg" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.7V8l2.2 1.4" />
    </svg>
  );
}

const IDLE_MS = 15000;
const HEARTBEAT_MS = 90000; // intervalo entre tareas de fondo (~1.5 min, ajustable)
const TASK_LABELS = [
  "Revisando nuevos clientes…",
  "Buscando actualizaciones de consumo…",
  "Recalculando riesgos del portfolio…",
  "Analizando señales de facturación…",
  "Actualizando watchlist…",
];
const STATE_LABEL = {
  working: "Trabajando", thinking: "Pensando…", speaking: "Respondiendo",
  sleeping: "Reposo", idle: "Activo",
};

export default function HomeWindow({ user, avatarVariant, onOpen, onPortfolioChange, activeCustomerId }) {
  const { t, lang } = useLang();
  const [stats, setStats] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [tasks, setTasks] = useState([]); // tareas en segundo plano
  const [pendingCreate, setPendingCreate] = useState(null); // { name } a confirmar
  const [creation, setCreation] = useState(null); // { name, steps:[{label,status}] }
  const [traces, setTraces] = useState([]); // log de actividad de BUBU
  const [showTraces, setShowTraces] = useState(false);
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
        setStats({
          atencion: cs.filter((c) => c.status !== "Stable").length,
          criticos: cs.filter((c) => c.status === "Critical").length,
          alerta: cs.filter((c) => c.status === "Warning").length,
          renovaciones: cs.filter((c) => (c.days_to_renewal ?? 999) <= 240).length,
          facturacion: cs.filter((c) => (c.signals ?? []).some((s) => s.domain === "Billing")).length,
        });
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

  // Tareas en segundo plano: cada ~3 min BUBU inicia una tarea de duración
  // ALEATORIA; aparece en la lista de acciones y se elimina al terminar.
  function startTask() {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const label = TASK_LABELS[Math.floor(Math.random() * TASK_LABELS.length)];
    setTasks((t) => [...t, { id, label }]);
    const dur = 6000 + Math.random() * 12000; // aleatorio 6–18s
    setTimeout(async () => {
      await refreshPortfolio();
      setTasks((t) => t.filter((x) => x.id !== id));
      // El monitoreo de fondo es del POOL → va al Centro de BUBU, no al log personal.
      logPoolActivity(label);
    }, dur);
  }
  useEffect(() => {
    const first = setTimeout(startTask, 6000); // una tarea visible al poco de cargar
    const beat = setInterval(startTask, HEARTBEAT_MS);
    return () => { clearTimeout(first); clearInterval(beat); };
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

  const working = tasks.length > 0;
  // Tu interacción tiene prioridad sobre la tarea de fondo.
  const bubu = (loading || greet.state === "loading") ? "thinking" : speaking ? "speaking" : working ? "working" : asleep ? "sleeping" : "idle";

  // Saludo inicial: lo GENERA el LLM (variado) y se muestra con efecto de escritura.
  useEffect(() => {
    if (greetStarted.current) return;
    greetStarted.current = true;
    const fallback = lang === "en" ? `Hi ${user} 👋 Ready when you are.` : `¡Hola, ${user}! 👋 Cuando quieras, empezamos.`;
    const instr = lang === "en"
      ? `[GREETING] Greet ${user} by name — warm, brief and varied. If they HAVE customers in THEIR portfolio, tell them how many to work on today and mention any critical one. If their portfolio is EMPTY, be PROACTIVE: tell them there are critical AVAILABLE customers (unclaimed) they can take to start with impact — name 1-2 of them — and invite them to claim one (e.g. "say 'take MamaMia'") or open the Dashboard. Don't list the whole pool. Don't open windows or use any markers.`
      : `[SALUDO] Saluda a ${user} por su nombre — cálido, breve y variado. Si TIENE clientes en SU portafolio, dile cuántos hay para hoy y menciona si alguno es crítico. Si su portafolio está VACÍO, sé PROACTIVO: dile que hay clientes críticos DISPONIBLES (sin tomar) que puede tomar para arrancar con impacto — menciona 1-2 por nombre — e invítalo a tomar uno (ej. "dime 'toma MamaMia'") o abrir el Dashboard. No listes todo el pool. No abras ventanas ni uses marcadores.`;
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
  }, []); // solo al montar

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
    const history = messages.map(({ role, content }) => ({ role, content }));
    setMessages((p) => [...p, { role: "user", content: msg }]);
    setInput("");
    setLoading(true);
    try {
      // Portfolio (sin customerId), pero con el cliente en foco como contexto
      // para resolver referencias sin tener que nombrarlo.
      const { reply, provider, model, actions } = await chat(msg, history, undefined, activeCustomerId, lang, user);
      setMessages((p) => [...p, { role: "assistant", content: reply, provider, model }]);
      setSpeaking(true);
      setTimeout(() => setSpeaking(false), 3000);
      // Ejecuta acciones de la IA (navegar por rutas / generar cliente mock)
      (actions ?? []).forEach(async (a) => {
        if (a.type === "navigate" && a.path) {
          navigate(a.path, onOpen);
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

  // Creación del expediente en ETAPAS visibles (simula consultar N sistemas).
  async function runCreation(name) {
    setPendingCreate(null);
    setCreation({
      name,
      steps: [
        { label: t("create.step1"), status: "running" },
        { label: t("create.step2"), status: "pending" },
        { label: t("create.step3"), status: "pending" },
      ],
    });
    const setStep = (i, status) =>
      setCreation((c) => (c ? { ...c, steps: c.steps.map((s, k) => (k === i ? { ...s, status } : s)) } : c));
    try {
      await sleep(2600); // simula la latencia de consultar varios sistemas
      const { id } = await createMockCustomer(name, user, lang);
      setStep(0, "done");
      setStep(1, "running");
      // Espera a que el análisis IA reemplace al base (máx ~40s).
      let aiReady = false;
      for (let t = 0; t < 8 && !aiReady; t++) {
        await sleep(5000);
        try {
          const d = await getAnalysis(id);
          if (d.findings && !d.findings.heuristic_only) aiReady = true;
        } catch { /* sigue intentando */ }
      }
      setStep(1, "done");
      setStep(2, "running");
      await refreshPortfolio();
      onPortfolioChange?.();
      onOpen("detalle", { id, title: name }, `detalle:${id}`);
      setStep(2, "done");
      // Archiva el trace en el log de actividad de BUBU (en vez de borrarlo).
      setTraces((tr) => [{
        id: `cr-${Date.now()}`, kind: "create", at: Date.now(),
        title: `${t("create.title", { name })}`,
        steps: [t("create.step1"), aiReady ? t("create.step2") : t("analysis.pending"), t("create.step3")],
      }, ...tr].slice(0, 40));
      setMessages((p) => [...p, { role: "assistant", content: aiReady ? t("create.done", { name }) : t("create.done_base", { name }) }]);
      setTimeout(() => setCreation(null), 1400);
    } catch (err) {
      setCreation(null);
      setMessages((p) => [...p, { role: "assistant", content: `No pude generar a ${name}: ${err.message}` }]);
    }
  }

  return (
    <div className="homew">
      <div className="homew-chathead">
        <BubuAvatar state={bubu} size={92} alive={wakePulse} variant={avatarVariant} />
        <span className={`bubu-state-badge st-${bubu}`}>{t("home.state." + bubu)}</span>
      </div>

      {/* Franja de estado fija (espacio propio de BUBU): siempre ocupa el mismo
          alto, así las tareas de fondo entran/salen sin mover el chat. */}
      <div className={`bubu-status${working ? " active" : ""}`}>
        {working ? (
          <>
            <span className="bubu-task-spin" />
            <span className="bubu-status-text"><b>{t("home.background")}</b> {tasks[tasks.length - 1].label}</span>
            {tasks.length > 1 && <span className="bubu-status-count">+{tasks.length - 1}</span>}
          </>
        ) : (
          <span className="bubu-status-idle">{t("home.idle")}</span>
        )}
        <button className={`bubu-trace-btn${showTraces ? " active" : ""}`} onClick={() => setShowTraces((s) => !s)} title={t("home.activity")}><LogIcon /> {traces.length}</button>
      </div>

      <div className="homew-conv-wrap">
        {showTraces && (
          <div className="bubu-traces">
            <div className="bubu-traces-h">
              <span className="traces-h-title"><LogIcon /> {t("home.activity")}</span>
              <button onClick={() => setShowTraces(false)} title={t("modal.cancel")} aria-label={t("modal.cancel")}>
                <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
              </button>
            </div>
            <div className="bubu-traces-body">
              {traces.length === 0 ? (
                <p className="muted small">{t("home.activity.empty")}</p>
              ) : (
                traces.map((tr) => (
                  <div key={tr.id} className={`trace trace-${tr.kind}`}>
                    <div className="trace-t">
                      <span className="trace-ic"><TraceIcon kind={tr.kind} /></span>
                      <span>{tr.title}</span>
                      <span className="trace-time">{fmtTime(tr.at)}</span>
                    </div>
                    {tr.steps && <ul className="trace-steps">{tr.steps.map((s, i) => <li key={i}>✓ {s}</li>)}</ul>}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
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
                <button onClick={() => send(null, t("home.q.changed"))}>{t("home.chip.changed")}</button>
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
        {loading && <div className="msg assistant"><div className="bubble assistant typing">{t("home.analyzing")}</div></div>}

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
                  {s.status === "running" ? <span className="bubu-task-spin" /> : <span className="st-ic">{s.status === "done" ? "✓" : "○"}</span>}
                  {s.label}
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
