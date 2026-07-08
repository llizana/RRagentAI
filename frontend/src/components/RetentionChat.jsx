import { useEffect, useRef, useState } from "react";
import { chat, getAnalysis, getCustomer } from "../api.js";
import BubuAvatar from "./BubuAvatar.jsx";
import Markdown from "../workspace/Markdown.jsx";

const SUGGESTIONS = [
  "¿Por qué está en riesgo este cliente?",
  "¿Qué cambió en los últimos 90 días?",
  "¿Qué obligaciones contractuales están en riesgo?",
  "¿Qué violaciones de política existen?",
  "¿Qué acciones deberíamos tomar?",
  "¿Qué pasa si no actuamos?",
];

function List({ title, items }) {
  if (!items?.length) return null;
  return (
    <div className="finding-block">
      <h5>{title}</h5>
      <ul>{items.map((it, i) => <li key={i}>{typeof it === "string" ? it : it.detail ? `${it.clause ?? it.policy}: ${it.detail}` : JSON.stringify(it)}</li>)}</ul>
    </div>
  );
}

export default function RetentionChat({ customerId, onBack, avatarVariant = 2 }) {
  const [customer, setCustomer] = useState(null);
  const [findings, setFindings] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const logRef = useRef(null);
  const atBottomRef = useRef(true);
  const [showJump, setShowJump] = useState(false);
  const [newReply, setNewReply] = useState(false);

  // BUBU avatar state derived from the conversation.
  const [speaking, setSpeaking] = useState(false);
  const bubuState = loading ? "thinking" : speaking ? "speaking" : "idle";

  useEffect(() => {
    getCustomer(customerId).then(setCustomer).catch(() => {});
    getAnalysis(customerId).then((d) => setFindings(d.findings)).catch(() => setFindings(null));
    setMessages([]);
  }, [customerId]);

  function isAtBottom() {
    const el = logRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  function scrollToBottom(smooth = true) {
    const el = logRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }

  function onScroll() {
    const atB = isAtBottom();
    atBottomRef.current = atB;
    setShowJump(!atB);
    if (atB) setNewReply(false);
  }

  // Auto-scroll when the user is already at the bottom; otherwise flag new content.
  useEffect(() => {
    if (atBottomRef.current) {
      scrollToBottom();
    } else {
      setShowJump(true);
      const last = messages[messages.length - 1];
      if (last?.role === "assistant") setNewReply(true);
    }
  }, [messages, loading]);

  function jump() {
    scrollToBottom();
    atBottomRef.current = true;
    setShowJump(false);
    setNewReply(false);
  }

  async function send(text) {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    const history = messages.map(({ role, content }) => ({ role, content }));
    atBottomRef.current = true; // sending implies focus on the latest exchange
    setMessages((p) => [...p, { role: "user", content: msg }]);
    setInput("");
    setLoading(true);
    try {
      const { reply, provider, model } = await chat(msg, history, customerId);
      setMessages((p) => [...p, { role: "assistant", content: reply, provider, model }]);
      setSpeaking(true);
      setTimeout(() => setSpeaking(false), 3500);
    } catch (e) {
      setMessages((p) => [...p, { role: "assistant", content: `Error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="screen chat-screen">
      <div className="screen-head">
        <div>
          <button className="link" onClick={onBack}>← Atrás</button>
          <h2>Renewal &amp; Retention Chat</h2>
          <p className="muted">{customer?.history.customer_name ?? customerId}</p>
        </div>
        <div className="bubu-wrap">
          <BubuAvatar state={bubuState} size={88} variant={avatarVariant} />
          <span className="bubu-status muted small">
            {bubuState === "thinking" ? "Pensando…" : bubuState === "speaking" ? "Respondiendo" : "BUBU"}
          </span>
        </div>
      </div>

      <div className="chat-layout">
        <section className="card chat-panel">
          <div className="chat-log" ref={logRef} onScroll={onScroll}>
            {messages.length === 0 && (
              <div className="suggestions">
                <p className="muted">Pregunta sobre este cliente:</p>
                {SUGGESTIONS.map((s) => (
                  <button key={s} className="chip" onClick={() => send(s)}>{s}</button>
                ))}
              </div>
            )}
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

          {(showJump || (loading && !atBottomRef.current)) && (
            <button className={`jump-btn ${newReply || loading ? "pulse" : ""}`} onClick={jump}>
              {loading ? "Generando… " : newReply ? "Nueva respuesta " : "Ir al final "}↓
            </button>
          )}

          <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Escribe tu pregunta…"
            />
            <button type="submit" disabled={loading}>Enviar</button>
          </form>
        </section>

        <aside className="card analysis-panel">
          <h3>Análisis</h3>
          {!findings && <p className="muted small">Sin análisis. Ejecuta la revisión del portafolio en el dashboard.</p>}
          {findings && (
            <>
              <p className="summary">{findings.summary}</p>
              <div className="finding-block">
                <h5>Causa raíz</h5>
                <p>{findings.root_cause?.explanation}</p>
                <List title="Evidencia" items={findings.root_cause?.evidence} />
              </div>
              <List title="Cláusulas incumplidas" items={findings.contract_review?.breached_clauses} />
              <List title="Obligaciones en riesgo" items={findings.contract_review?.at_risk_obligations} />
              <List title="Violaciones de política" items={findings.policy_review?.violations} />
              <List title="Acciones inmediatas" items={findings.recommendations?.immediate} />
              <List title="Corto plazo" items={findings.recommendations?.short_term} />
              <List title="Renovación" items={findings.recommendations?.renewal} />
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
