import { useEffect, useRef, useState } from "react";
import { getCustomers, chat } from "../api.js";
import BubuAvatar from "../components/BubuAvatar.jsx";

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

export default function HomeWindow({ user, avatarVariant, onOpen }) {
  const [stats, setStats] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [tasks, setTasks] = useState([]); // tareas en segundo plano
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

  const working = tasks.length > 0;
  // Tu interacción tiene prioridad sobre la tarea de fondo.
  const bubu = loading ? "thinking" : speaking ? "speaking" : working ? "working" : asleep ? "sleeping" : "idle";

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
      const { reply, provider, model, actions } = await chat(msg, history); // portfolio (sin customerId)
      setMessages((p) => [...p, { role: "assistant", content: reply, provider, model }]);
      setSpeaking(true);
      setTimeout(() => setSpeaking(false), 3000);
      // Ejecuta acciones de la IA (abrir ventanas)
      (actions ?? []).forEach((a) => {
        if (a.type !== "open_window") return;
        if (a.target === "clientes") onOpen("clientes");
        else if ((a.target === "detalle" || a.target === "chat") && a.id) onOpen("detalle", { id: a.id }, `detalle:${a.id}`);
      });
    } catch (err) {
      setMessages((p) => [...p, { role: "assistant", content: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="homew">
      <div className="homew-chathead">
        <BubuAvatar state={bubu} size={92} alive={wakePulse} variant={avatarVariant} />
        <span className={`bubu-state-badge st-${bubu}`}>{STATE_LABEL[bubu]}</span>
      </div>

      {tasks.length > 0 && (
        <div className="bubu-tasks">
          <span className="bubu-tasks-h">⚙ BUBU trabajando en segundo plano</span>
          {tasks.map((t) => (
            <div key={t.id} className="bubu-task"><span className="bubu-task-spin" />{t.label}</div>
          ))}
        </div>
      )}

      <div className="homew-conv-wrap">
        <button className="conv-nav up" disabled={!canUp} onClick={() => scrollConv(-220)} title="Subir">▲</button>
        <div className="homew-conv" ref={logRef} onScroll={updateNav}>
        {/* mensaje inicial de BUBU (conversacional, mismo estilo del chat) */}
        <div className="msg assistant">
          <div className="bubble assistant">
            <p className="hw-greet">Hola, {user} 👋</p>
            <p>
              He revisado tu portfolio completo.{" "}
              {stats == null ? "Analizando…" : (
                <><strong className="accent-red">{stats.atencion} cliente{stats.atencion === 1 ? "" : "s"}</strong> requiere{stats.atencion === 1 ? "" : "n"} atención.</>
              )}
            </p>
            {stats && (
              <p className="hw-summary">
                <b>{stats.criticos}</b> crítico · <b>{stats.alerta}</b> en alerta · <b>{stats.renovaciones}</b> renovación próxima · <b>{stats.facturacion}</b> anomalía de facturación
              </p>
            )}
          </div>
          {messages.length === 0 && (
            <div className="hw-chips">
              <button onClick={() => onOpen("clientes")}>≣ Ver clientes en riesgo</button>
              <button onClick={() => send(null, "¿Qué clientes están en riesgo crítico y por qué?")}>Clientes críticos</button>
              <button onClick={() => send(null, "¿Qué cambió en el portfolio en los últimos 90 días?")}>¿Qué cambió?</button>
            </div>
          )}
        </div>

        {messages.map((m, i) => (
          <div key={i} ref={i === messages.length - 1 ? lastMsgRef : null} className={`msg ${m.role}`}>
            <div className={`bubble ${m.role}`}>{m.content}</div>
            {m.role === "assistant" && m.model && <div className="msg-meta">vía {m.provider} · {m.model}</div>}
          </div>
        ))}
        {loading && <div className="msg assistant"><div className="bubble assistant typing">Generando…</div></div>}
        </div>
        <button className="conv-nav down" disabled={!canDown} onClick={() => scrollConv(220)} title="Bajar">▼</button>
      </div>

      <form className="homew-chat" onSubmit={send}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Escribe tu pregunta a BUBU…" />
        <button type="submit" disabled={loading}>➤</button>
      </form>
    </div>
  );
}
