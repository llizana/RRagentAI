import { useEffect, useRef, useState } from "react";
import { getCustomers, chat } from "../api.js";
import BubuAvatar from "./BubuAvatar.jsx";
import ProviderSwitch from "./ProviderSwitch.jsx";
import Markdown from "../workspace/Markdown.jsx";

/**
 * Página principal minimalista (Fase 1 del rediseño).
 * BUBU saluda con datos reales del portfolio y ofrece el chat + acceso a la
 * lista de clientes. Toda la información detallada vive en modales/drawers
 * que se abren bajo demanda (fases siguientes).
 */
export default function HomeAgent({ user, onLogout, onOpenClients, avatarVariant = 2, onToggleAvatar }) {
  const [attention, setAttention] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [working, setWorking] = useState(false); // tarea en curso (heartbeat)
  const [asleep, setAsleep] = useState(false); // reposo por inactividad
  const [wakePulse, setWakePulse] = useState(false); // corazón + halo al despertar
  const logRef = useRef(null);
  const idleTimer = useRef(null);
  const pulseTimer = useRef(null);
  const prevAsleep = useRef(false);

  function triggerPulse() {
    setWakePulse(true);
    clearTimeout(pulseTimer.current);
    pulseTimer.current = setTimeout(() => setWakePulse(false), 2800);
  }

  const IDLE_MS = 15000; // duerme tras 15s sin interacción
  const HEARTBEAT_MS = 60000; // revisa el portfolio cada 1 min

  function refreshPortfolio() {
    return getCustomers()
      .then((d) => setAttention(d.customers.filter((c) => c.status !== "Stable").length))
      .catch(() => {});
  }

  useEffect(() => {
    refreshPortfolio();
    triggerPulse(); // pulso de vida al cargar (despierta)
    return () => clearTimeout(pulseTimer.current);
  }, []);

  // Pulso de vida (corazón + halo) cada vez que despierta del reposo.
  useEffect(() => {
    if (prevAsleep.current && !asleep) triggerPulse();
    prevAsleep.current = asleep;
  }, [asleep]);

  // Reposo por inactividad: cualquier actividad lo despierta y reinicia el reloj.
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

  // Heartbeat: cada 3 min BUBU revisa el portfolio (tarea real) y lo muestra.
  useEffect(() => {
    const beat = setInterval(async () => {
      setWorking(true);
      await refreshPortfolio();
      setTimeout(() => setWorking(false), 4000); // mantiene el gesto visible
    }, HEARTBEAT_MS);
    return () => clearInterval(beat);
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const conversing = messages.length > 0;
  const bubu = working
    ? "working"
    : loading
    ? "thinking"
    : speaking
    ? "speaking"
    : asleep
    ? "sleeping"
    : "idle";

  async function send(text) {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    const history = messages.map(({ role, content }) => ({ role, content }));
    setMessages((p) => [...p, { role: "user", content: msg }]);
    setInput("");
    setLoading(true);
    try {
      const { reply, provider, model } = await chat(msg, history); // sin customerId → portfolio
      setMessages((p) => [...p, { role: "assistant", content: reply, provider, model }]);
      setSpeaking(true);
      setTimeout(() => setSpeaking(false), 3000);
    } catch (e) {
      setMessages((p) => [...p, { role: "assistant", content: `Error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  const initial = (user?.[0] ?? "?").toUpperCase();

  return (
    <div className="home">
      <header className="home-topbar">
        <div className="home-brand">
          <img src="/logo.png" alt="BUBU" className="home-logo" />
          <div className="home-brand-text">
            <strong>BUBU</strong>
            <span className="muted small">Renewal Intelligence Agent</span>
          </div>
        </div>
        <div className="home-top-right">
          <button className="icon-btn avatar-toggle" title="Cambiar avatar" onClick={onToggleAvatar}>
            Avatar {Number(avatarVariant) === 1 ? "1" : "2"}
          </button>
          <ProviderSwitch />
          <button className="icon-btn" title="Notificaciones">🔔</button>
          <button className="avatar-chip" onClick={onLogout} title="Cerrar sesión">{initial}</button>
        </div>
      </header>

      <main className="home-main">
        {!conversing ? (
          <div className="home-hero">
            <BubuAvatar state={bubu} size={128} alive={wakePulse} variant={avatarVariant} />
            <h1 className="home-greet">Hola, {user}</h1>
            <p className="home-sub">
              He revisado tu portfolio completo.
              <br />
              {attention == null ? (
                <span className="muted">Analizando tu portfolio…</span>
              ) : attention === 0 ? (
                <span>Todo en orden, ningún cliente requiere atención.</span>
              ) : (
                <>
                  <strong className="accent-red">{attention} cliente{attention === 1 ? "" : "s"}</strong>{" "}
                  requiere{attention === 1 ? "" : "n"} atención.
                </>
              )}
            </p>
            <button className="pill-btn" onClick={onOpenClients}>≣ Ver lista de clientes</button>
            {working ? (
              <p className="bubu-status-line working">🔄 Revisando tu portfolio…</p>
            ) : asleep ? (
              <p className="bubu-status-line muted">💤 En reposo · escríbeme para despertarme</p>
            ) : null}
          </div>
        ) : (
          <>
            <div className="home-chat-head">
              <BubuAvatar state={bubu} size={128} alive={wakePulse} variant={avatarVariant} />
              <span className="muted small">Conversando con BUBU sobre tu portfolio</span>
            </div>
            <div className="home-conversation" ref={logRef}>
              {messages.map((m, i) => (
                <div key={i} className={`msg ${m.role}`}>
                  <div className={`bubble ${m.role}`}>{m.role === "assistant" ? <Markdown text={m.content} /> : m.content}</div>
                  {m.role === "assistant" && m.model && (
                    <div className="msg-meta">vía {m.provider} · {m.model}</div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="msg assistant">
                  <div className="bubble assistant typing">Generando respuesta…</div>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <form className="home-composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <button type="button" className="attach-btn" title="Adjuntar (próximamente)" disabled>📎</button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pregunta a BUBU…"
        />
        <button type="submit" className="send-btn" disabled={loading}>➤</button>
      </form>
    </div>
  );
}
