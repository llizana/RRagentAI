import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Stethoscope, ClockCountdown, ShieldCheck, Warning } from "@phosphor-icons/react";
import { request, getRecentBeats, getRecentEvents } from "../../api.js";
import BubuAvatar2 from "../../components/BubuAvatar2.jsx";
import PipelineBubu from "../../components/PipelineBubu.jsx";
import { useT } from "../../i18n.jsx";

const POLL_FAST_MS = 15000;  // scheduler, beats, eventos, cola — cambian en segundos
const POLL_SLOW_MS = 60000;  // clientes, programas, health, provider — cambian en minutos

function fmtTime(iso) {
  if (!iso) return "—";
  const diff = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (diff < 60) return `Hace ${diff}s`;
  if (diff < 3600) return `Hace ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Hace ${Math.floor(diff / 3600)}h`;
  return `Hace ${Math.floor(diff / 86400)}d`;
}
function num(n, fallback = "—") { return n != null ? n.toLocaleString() : fallback; }

// ── Iconos SVG ──────────────────────────────────────────────────────────────
const Icon = {
  pulse:    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>,
  users:    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  folder:   <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>,
  alert:    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  cpu:      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>,
  check:    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  arrow:    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>,
  activity: <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  clock:    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  dot:      (ok) => <span className={`cc-engine-dot ${ok ? "ok" : "off"}`} />,
};

// Deriva el estado de BUBU según actividad real del sistema
function deriveBubuState(scheduler, activity) {
  // Halo activo solo cuando hay programas ejecutándose en este momento
  if (scheduler?.inFlight?.length > 0) return "working";
  // Scheduler corriendo pero sin trabajo activo = monitoreando
  if (scheduler?.running) return "idle";
  const lastTs = activity?.items?.[0]?.timestamp;
  if (!lastTs) return "sleeping";
  const minsAgo = (Date.now() - new Date(lastTs)) / 60000;
  if (minsAgo < 30) return "idle";
  return "sleeping";
}

// Cicla el avatar entre estados cuando está idle
const IDLE_CYCLE = ["idle", "idle", "idle", "thinking", "idle", "idle", "happy", "idle"];


// Color por proveedor
const PROVIDER_META = {
  openai:   { bg: "#052e16", text: "#4ade80", ring: "#22c55e", initial: "O" },
  geai:     { bg: "#0c1a3a", text: "#60a5fa", ring: "#3b82f6", initial: "G" },
  deepseek: { bg: "#2e1065", text: "#c084fc", ring: "#a855f7", initial: "D" },
};
function pmeta(id) { return PROVIDER_META[id] ?? { bg: "#1f2937", text: "#9ca3af", ring: "#6b7280", initial: (id?.[0] ?? "?").toUpperCase() }; }

const BrainIcon = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.5 2a2.5 2.5 0 0 1 2.45 2H12a2.5 2.5 0 0 1 4.95.5c.91.28 1.55 1.14 1.55 2.07 0 .6-.22 1.15-.58 1.57.37.44.58.99.58 1.58 0 1.22-.87 2.24-2.03 2.44A3 3 0 0 1 13.5 14H13v5a2 2 0 0 1-4 0v-5h-.5a3 3 0 0 1-2.97-2.84C4.87 10.72 4 9.7 4 8.5c0-.59.21-1.14.58-1.57A2.5 2.5 0 0 1 4 5.5C4 4.12 5.12 3 6.5 3c.12 0 .23.01.34.02A2.5 2.5 0 0 1 9.5 2z"/>
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

// ── Dropdown de modelo IA (cerebro de BUBU) ──────────────────────────────────
function ModelPicker({ providers, activeId, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const active = providers.find((p) => p.id === activeId);
  const am = pmeta(activeId);

  useEffect(() => {
    function close(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="cc-mpicker" ref={ref}>
      {/* Trigger */}
      <button
        className={`cc-mpicker-trigger ${open ? "open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        style={{ "--pcolor": am.ring }}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="cc-mpicker-badge" style={{ background: am.bg, color: am.text }}>
          {am.initial}
        </span>
        <span className="cc-mpicker-info">
          <span className="cc-mpicker-name">{active?.label ?? "—"}</span>
          <span className="cc-mpicker-model">{active?.model ?? ""}</span>
        </span>
        <span className="cc-mpicker-pill" style={{ color: am.ring, borderColor: am.ring }}>ACTIVO</span>
        <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`cc-mpicker-chev ${open ? "open" : ""}`}><polyline points="6 9 12 15 18 9"/></svg>
      </button>

      {/* Panel */}
      {open && (
        <div className="cc-mpicker-panel" role="listbox">
          <div className="cc-mpicker-hdr">
            <BrainIcon />
            <span>Cerebro de BUBU — selecciona el modelo</span>
          </div>
          <ul className="cc-mpicker-list">
            {providers.map((p) => {
              const m = pmeta(p.id);
              const isActive = p.id === activeId;
              return (
                <li
                  key={p.id}
                  role="option"
                  aria-selected={isActive}
                  className={`cc-mpicker-opt ${isActive ? "active" : ""} ${!p.available ? "disabled" : ""}`}
                  style={{ "--pcolor": m.ring }}
                  onClick={() => { if (p.available) { onChange(p.id); setOpen(false); } }}
                >
                  <span className="cc-mpicker-badge lg" style={{ background: m.bg, color: m.text }}>{m.initial}</span>
                  <span className="cc-mpicker-info">
                    <span className="cc-mpicker-name">{p.label}</span>
                    <span className="cc-mpicker-model">{p.model}</span>
                  </span>
                  {!p.available && <span className="cc-mpicker-na">No disponible</span>}
                  {isActive && <span className="cc-mpicker-check" style={{ color: m.ring }}><CheckIcon /></span>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

const RefreshIcon = ({ spinning }) => (
  <svg
    viewBox="0 0 24 24" width="13" height="13" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    style={spinning ? { animation: "cc-spin 1s linear infinite" } : undefined}
  >
    <polyline points="23 4 23 10 17 10"/>
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
  </svg>
);

// ── Sección: Estado general ──────────────────────────────────────────────────
const HEARTBEAT_FREQUENCIES = [
  { ms: 60_000,    label: "1 min" },
  { ms: 300_000,   label: "5 min" },
  { ms: 900_000,   label: "15 min" },
  { ms: 1_800_000, label: "30 min" },
  { ms: 3_600_000, label: "1 h" },
];

function EstadoGeneral({ scheduler, health, activity, provider, onProviderChange, onRefresh, onToggleScheduler, onFrequencyChange, mockEnabled, onToggleMock, mock2Running, onToggleMock2 }) {
  const t         = useT();
  const lastEval  = activity?.items?.[0]?.timestamp;
  const providers = provider?.providers ?? [];
  const activeId  = provider?.active ?? "";

  const [tasks, setTasks]         = useState([]);
  const [taskLabel, setTaskLabel]  = useState("");
  const [staleCount, setStaleCount] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const cycleRef  = useRef(0);

  // Detectar análisis obsoletos
  function pollStale() {
    request("/api/admin/analysis/stale")
      .then((d) => setStaleCount(d.count ?? 0))
      .catch(() => {});
  }
  useEffect(() => {
    pollStale();
    const t = setInterval(pollStale, 30000);
    return () => clearInterval(t);
  }, []);

  function handleRefreshStale() {
    if (refreshing) return;
    setRefreshing(true);
    request("/api/admin/analysis/refresh-stale", { method: "POST" })
      .then(() => {
        setTimeout(() => {
          setRefreshing(false);
          setStaleCount(0);
          onRefresh?.();
        }, 3000);
      })
      .catch(() => setRefreshing(false));
  }


  // Estado de BUBU: heartbeat tiene prioridad, luego scheduler/actividad, luego ciclo
  const working   = tasks.length > 0;
  const baseState = working ? "working" : deriveBubuState(scheduler, activity);
  const [liveState, setLiveState] = useState(baseState);

  useEffect(() => {
    setLiveState(baseState);
    if (baseState === "sleeping" || baseState === "working") return;
    const id = setInterval(() => {
      cycleRef.current = (cycleRef.current + 1) % IDLE_CYCLE.length;
      setLiveState(IDLE_CYCLE[cycleRef.current]);
    }, 4000);
    return () => clearInterval(id);
  }, [baseState]);

  const online      = baseState !== "sleeping";
  const healthKey   = String(health?.status ?? "").toLowerCase();

  return (
    <div className="ai-header">

      {/* ── Identity ─────────────────────────────────────────────────────── */}
      <div className="ai-identity">
        <div className="ai-avatar-wrap">
          <BubuAvatar2 state={liveState} size={48} alive />
          <span className={`ai-online-dot ${online ? "on" : "off"}`} />
        </div>
        <div className="ai-name-block">
          <span className="ai-name-row">
            <span className="ai-name">BUBU</span>
            <span className="ai-subtitle">
              {t("bubu.agent.type")}
              <svg viewBox="0 0 16 16" width="10" height="10" fill="currentColor" aria-hidden="true" style={{ marginLeft: "0.25rem", color: "#f59e0b", verticalAlign: "middle" }}>
                <path d="M8 1l1.8 3.6 4 .6-2.9 2.8.7 4L8 10l-3.6 1.9.7-4L2.2 5.2l4-.6z"/>
              </svg>
            </span>
          </span>
          {providers.length > 0 && (
            <div className="cc-mpicker-group">
              <span className="cc-mpicker-label">{t("ai.reasoning_provider")}</span>
              <ModelPicker providers={providers} activeId={activeId} onChange={onProviderChange} />
            </div>
          )}
        </div>
      </div>

      <div className="ai-sep" />

      {/* ── Status chips ─────────────────────────────────────────────────── */}
      <div className="ai-chips">
        <button
          className={`ai-chip ai-chip--toggle${scheduler?.running ? " active" : ""}`}
          onClick={onToggleScheduler}
          aria-label={scheduler?.running ? "Detener heartbeat" : "Iniciar heartbeat"}
        >
          <span className={`ai-dot${scheduler?.running ? " pulse" : ""}`} />
          Heartbeat
        </button>
        <select
          className="ai-freq-select"
          value={scheduler?.tickMs ?? 300_000}
          onChange={(e) => onFrequencyChange(Number(e.target.value))}
          title={t("ai.heartbeat_frequency")}
          aria-label={t("ai.heartbeat_frequency")}
        >
          {HEARTBEAT_FREQUENCIES.map((f) => (
            <option key={f.ms} value={f.ms}>{f.label}</option>
          ))}
        </select>
        <button
          className={`ai-chip ai-chip--toggle${mockEnabled ? " active" : ""}`}
          onClick={onToggleMock}
          aria-label={mockEnabled ? "Desactivar mock" : "Activar mock"}
        >
          <span className={`ai-dot${mockEnabled ? " pulse" : ""}`} />
          Mock
        </button>
        <button
          className={`ai-chip ai-chip--toggle${mock2Running ? " active" : ""}`}
          onClick={onToggleMock2}
          aria-label={mock2Running ? "Detener Mock-2" : "Iniciar Mock-2"}
        >
          <span className={`ai-dot${mock2Running ? " pulse" : ""}`} />
          Mock-2
        </button>
      </div>

      <div className="ai-sep" />

      {/* ── Info blocks ──────────────────────────────────────────────────── */}
      <div className="ai-infos">
        <div className="ai-info">
          <span className="ai-info-label">Platform Health</span>
          <span className={`ai-info-val ai-health-${healthKey}`}>
            {health?.status ?? "—"}
            {health && <span className="ai-info-dim"> {health.healthy}/{health.components}</span>}
          </span>
        </div>
        <div className="ai-info">
          <span className="ai-info-label">Programs</span>
          <span className="ai-info-val">{num(scheduler?.activePrograms)}<span className="ai-info-dim"> active</span></span>
        </div>
        <div className="ai-info">
          <span className="ai-info-label">Last Evaluation</span>
          <span className="ai-info-val">{fmtTime(lastEval)}</span>
        </div>
        <div className="ai-info">
          <span className="ai-info-label">AI Analysis</span>
          <span className="ai-info-val">
            {staleCount == null ? "—"
              : staleCount === 0
                ? <span className="ai-analysis-ok">{Icon.check} Up to date</span>
                : <span className="ai-analysis-warn">{staleCount} stale</span>
            }
          </span>
        </div>
      </div>

      {/* ── Refresh ──────────────────────────────────────────────────────── */}
      <button
        className={`ai-refresh${refreshing ? " spinning" : ""}`}
        onClick={handleRefreshStale}
        disabled={refreshing}
        aria-label="Refrescar análisis desactualizados"
      >
        <RefreshIcon spinning={refreshing} />
      </button>

    </div>
  );
}


// ── Sección: Pipeline / Cola de atención ────────────────────────────────────
const C_CRIT = "#ef4444";
const C_WARN = "#f59e0b";
const C_STBL = "#22c55e";

function Sparkline({ data, color }) {
  const W = 88, H = 36;
  if (!data || data.length === 0) return <div style={{ height: H }} />;
  if (data.length === 1) {
    const y = H / 2;
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: "block", overflow: "visible" }}>
        <line x1={0} y1={y} x2={W} y2={y} stroke={color} strokeWidth={1.5} strokeOpacity={0.4} strokeDasharray="3 3" />
        <circle cx={W / 2} cy={y} r={3} fill={color} fillOpacity={0.85} />
      </svg>
    );
  }
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => [
    (i / (data.length - 1)) * W,
    H - 4 - ((v - min) / range) * (H - 8),
  ]);
  // Curvas suaves tipo ECG (bezier cúbico)
  const lineParts = pts.map((p, i) => {
    if (i === 0) return `M${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    const prev = pts[i - 1];
    const cx = (p[0] - prev[0]) * 0.2;
    return `C${(prev[0]+cx).toFixed(1)},${prev[1].toFixed(1)} ${(p[0]-cx).toFixed(1)},${p[1].toFixed(1)} ${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  });
  const line = lineParts.join(" ");
  const area = `${line} L${W},${H} L0,${H} Z`;
  const uid  = color.replace("#", "");
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: "block", overflow: "visible" }}>
      <defs>
        <linearGradient id={`sg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#sg-${uid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function KpiHealthCard({ label, count, color, icon, history, storageKey }) {
  const qKey   = `bubu_kpi_delta_${storageKey}`;
  const valKey = `bubu_kpi_lastval_${storageKey}`;

  const [queue, setQueue] = useState(() => {
    try { const s = localStorage.getItem(qKey); return s ? JSON.parse(s) : []; }
    catch { return []; }
  });

  // Inicialización síncrona de lastValRef desde localStorage (antes del primer efecto)
  const lastValRef = useRef(null);
  const lsInitRef  = useRef(false);
  if (!lsInitRef.current) {
    lsInitRef.current = true;
    try { const s = localStorage.getItem(valKey); if (s !== null) lastValRef.current = JSON.parse(s); } catch {}
  }

  useEffect(() => {
    const prev = lastValRef.current;
    lastValRef.current = count;
    try { localStorage.setItem(valKey, JSON.stringify(count)); } catch {}
    if (prev === null || prev === count) return;
    setQueue(q => {
      const next = [{ value: count - prev, id: Date.now() }, ...q].slice(0, 3);
      try { localStorage.setItem(qKey, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [count]);

  // Siempre 3 slots: rellena con null los vacíos (oldest arriba, newest abajo)
  const slots       = Array(3).fill(null).map((_, i) => queue[2 - i] ?? null);
  const latestDelta = queue[0]?.value ?? null;
  const badgeColor  = latestDelta !== null && latestDelta < 0 ? "var(--c-ok)" : color;

  return (
    <div className="cc-kpi-health-card">
      <div className="cc-kpi-health-top">
        <span className="cc-kpi-health-label">{label}</span>
        <span
          className="cc-kpi-health-badge cc-kpi-badge-transition"
          style={{ color: badgeColor, background: badgeColor + "22" }}
        >{icon}</span>
      </div>
      <div className="cc-kpi-health-main">
        <div className="cc-kpi-health-left">
          <div className="cc-kpi-health-num" style={{ color }}>{num(count)}</div>
          <div className="cc-delta-stack">
            {slots.map((item, i) => {
              const isNewest  = i === 2;
              const opacity   = isNewest ? 1 : i === 1 ? 0.45 : 0.18;
              const itemColor = item && item.value > 0 ? color : item && item.value < 0 ? "var(--c-ok)" : "var(--muted)";
              return (
                <span
                  key={item ? item.id : `empty-${i}`}
                  className={`cc-delta-stack-item${isNewest && item ? " cc-delta-push-in" : ""}`}
                  style={{ opacity: item ? opacity : 0.1, color: itemColor }}
                >
                  {item ? `${item.value > 0 ? "▲" : "▼"} ${Math.abs(item.value)}` : "—"}
                </span>
              );
            })}
          </div>
        </div>
        <Sparkline data={history} color={color} />
      </div>
    </div>
  );
}

function Pipeline({ queue, scheduler }) {
  const t = useT();
  const q        = queue ?? [];
  const total    = q.length;
  const isActive = (e) => e.assignedExecutive || e.portfolioOwner || e.queueStatus === "InProgress" || e.queueStatus === "Active";
  const critical        = q.filter((e) => e.healthStatus === "Critical").length;
  const warning         = q.filter((e) => e.healthStatus === "Warning").length;
  const healthy         = Math.max(0, total - critical - warning);
  const criticalActive  = q.filter((e) => e.healthStatus === "Critical" && isActive(e)).length;
  const warningActive   = q.filter((e) => e.healthStatus === "Warning"  && isActive(e)).length;
  const healthyActive   = q.filter((e) => !["Critical","Warning"].includes(e.healthStatus) && isActive(e)).length;
  const inProgress      = criticalActive + warningActive + healthyActive;
  const pending         = Math.max(0, (critical - criticalActive) + (warning - warningActive));
  const active          = scheduler?.running;

  // Sesión = runningSince del backend.
  // La limpieza es SÍNCRONA para que los hijos lean localStorage ya limpio.
  // lastValidSession se congela cuando el backend se apaga (session=null),
  // evitando que los cards se remonten y pierdan su estado.
  const session          = scheduler?.runningSince ?? null;
  const lastSessionRef   = useRef(undefined);
  const lastValidSession = useRef(localStorage.getItem("bubu_kpi_session") ?? "init");
  if (session && lastSessionRef.current !== session) {
    lastSessionRef.current = session;
    const storedSession = localStorage.getItem("bubu_kpi_session");
    if (storedSession !== session) {
      ['critical','warning','healthy'].forEach(k => {
        try { localStorage.removeItem(`bubu_kpi_delta_${k}`); } catch {}
        try { localStorage.removeItem(`bubu_kpi_lastval_${k}`); } catch {}
      });
      try { localStorage.removeItem("bubu_kpi_hist"); } catch {}
      try { localStorage.setItem("bubu_kpi_session", session); } catch {}
    }
    lastValidSession.current = session;
  }
  const sessionKey = lastValidSession.current;

  const [hist, setHist] = useState(() => {
    try {
      const s = localStorage.getItem("bubu_kpi_hist");
      return s ? JSON.parse(s) : { critical: [], warning: [], healthy: [] };
    } catch { return { critical: [], warning: [], healthy: [] }; }
  });

  useEffect(() => {
    if (total === 0) return;
    setHist(prev => {
      const add = (arr, val) =>
        arr.length === 0 || arr[arr.length - 1] !== val
          ? [...arr.slice(-29), val]   // siempre siembra el primero; máx 30 puntos
          : arr;
      const next = {
        critical: add(prev.critical, critical),
        warning:  add(prev.warning,  warning),
        healthy:  add(prev.healthy,  healthy),
      };
      // referencia de arrays: si ninguno cambió, devolver prev para evitar re-render
      if (next.critical === prev.critical &&
          next.warning  === prev.warning  &&
          next.healthy  === prev.healthy) return prev;
      try { localStorage.setItem("bubu_kpi_hist", JSON.stringify(next)); } catch {}
      return next;
    });
  }, [critical, warning, healthy]);

  return (
    <div className="cc-panel cc-pipeline">
      <div className="cc-pipe-header">
        <div style={{ display: "flex", flexDirection: "column", gap: "0.1rem" }}>
          <span className="cc-panel-title" style={{ margin: 0 }}>{t("wq.dash.title")}</span>
          <span style={{ fontSize: "0.62rem", color: "var(--dim)", fontWeight: 400 }}>{t("wq.dash.sub")}</span>
        </div>
      </div>

      {/* KPI cards: En Riesgo / Deterioro / Saludable */}
      <div className="cc-kpi-health-row">
        <KpiHealthCard
          key={`critical-${sessionKey}`}
          label={t("wq.health.critical")}
          count={critical}
          color={C_CRIT}
          icon={<Warning size={16} weight="fill" />}
          history={hist.critical}
          storageKey="critical"
        />
        <KpiHealthCard
          key={`warning-${sessionKey}`}
          label={t("wq.health.warning")}
          count={warning}
          color={C_WARN}
          icon={<ClockCountdown size={16} weight="fill" />}
          history={hist.warning}
          storageKey="warning"
        />
        <KpiHealthCard
          key={`healthy-${sessionKey}`}
          label={t("wq.health.stable")}
          count={healthy}
          color={C_STBL}
          icon={<ShieldCheck size={16} weight="fill" />}
          history={hist.healthy}
          storageKey="healthy"
        />
      </div>

      {/* Estado de atención */}
      <div className="cc-pipe-divider" />
      <div className="cc-pipe-attention">
        <div className="cc-pipe-att-card inprog">
          <div className="cc-att-hero">
            <Stethoscope size={30} weight="duotone" color="#60a5fa" />
            <span className="cc-pipe-att-num" style={{ color: "#60a5fa" }}>{num(inProgress)}</span>
          </div>
          <div className="cc-att-info">
            <span className="cc-pipe-att-lbl">En atención</span>
            <div className="cc-att-breakdown">
              {criticalActive > 0 && <span className="cc-att-chip" style={{ color: C_CRIT }}>{criticalActive} {t("wq.health.critical").toLowerCase()}</span>}
              {warningActive  > 0 && <span className="cc-att-chip" style={{ color: C_WARN }}>{warningActive} {t("wq.health.warning").toLowerCase()}</span>}
              {healthyActive  > 0 && <span className="cc-att-chip" style={{ color: C_STBL }}>{healthyActive} {t("wq.health.stable").toLowerCase()}</span>}
            </div>
          </div>
        </div>
        <div className="cc-pipe-att-sep" />
        <div className="cc-pipe-att-card pending">
          <div className="cc-att-hero">
            <ClockCountdown size={30} weight="duotone" color={C_WARN} />
            <span className="cc-pipe-att-num" style={{ color: C_WARN }}>{num(pending)}</span>
          </div>
          <div className="cc-att-info">
            <span className="cc-pipe-att-lbl">Sin atender</span>
            <div className="cc-att-breakdown">
              {(critical - criticalActive) > 0 && <span className="cc-att-chip" style={{ color: C_CRIT }}>{critical - criticalActive} {t("wq.health.critical").toLowerCase()}</span>}
              {(warning  - warningActive)  > 0 && <span className="cc-att-chip" style={{ color: C_WARN }}>{warning  - warningActive} {t("wq.health.warning").toLowerCase()}</span>}
            </div>
          </div>
        </div>
        <div className="cc-pipe-att-sep" />
        <div className="cc-pipe-att-card done">
          <div className="cc-att-hero">
            <ShieldCheck size={30} weight="duotone" color={C_STBL} />
            <span className="cc-pipe-att-num" style={{ color: C_STBL }}>{num(healthy)}</span>
          </div>
          <div className="cc-att-info">
            <span className="cc-pipe-att-lbl">{t("wq.health.stable")}</span>
            <div className="cc-att-breakdown">
              <span className="cc-att-chip" style={{ color: C_STBL }}>monitoreados</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Sección: Programas de salud ──────────────────────────────────────────────
function ProgramasSalud({ programs, queue, navigate }) {
  const t = useT();
  const programList = Array.isArray(programs) ? programs : programs?.programs ?? [];
  return (
    <div className="cc-panel cc-programs">
      <div className="cc-panel-title cc-panel-title-row">
        {t("dash.monitoring.title")}
        <button className="cc-panel-link" onClick={() => navigate("/admin/monitoring")}>{t("dash.seeAll")} →</button>
      </div>
      <table className="cc-table">
        <thead><tr><th>{t("dash.col.program")}</th><th>{t("dash.col.status")}</th><th>{t("dash.col.clients")}</th></tr></thead>
        <tbody>
          {programList.length === 0
            ? <tr><td colSpan={3} className="muted">Sin programas configurados</td></tr>
            : programList.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong></td>
                  <td><span className={`cc-prog-status ${p.status === "active" ? "ok" : "off"}`}>{p.status === "active" ? "Activo" : "Inactivo"}</span></td>
                  <td>{p.customerCount ?? "—"}</td>
                </tr>
              ))}
        </tbody>
        {programList.length > 0 && (() => {
          const total = programList.reduce((s, p) => s + (p.customerCount ?? 0), 0);
          return (
            <tfoot>
              <tr className="cc-prog-total">
                <td colSpan={2}>Total</td>
                <td>{total}</td>
              </tr>
            </tfoot>
          );
        })()}
      </table>
    </div>
  );
}

// ── Sección: Motores BUBU ────────────────────────────────────────────────────
function MotoresBubu({ activity, scheduler }) {
  const lastByCategory = {};
  (activity?.items ?? []).forEach((e) => {
    if (!lastByCategory[e.category]) lastByCategory[e.category] = e.timestamp;
  });
  const lastSched = activity?.items?.find((e) => e.category === "Scheduler")?.timestamp;

  const engines = [
    { name: "Health Score Engine",    cat: "Customer Health", ok: true  },
    { name: "Signals Engine",         cat: "Scheduler",        ok: true  },
    { name: "Findings Engine",        cat: "Customer Health",  ok: true  },
    { name: "Work Queue Engine",      cat: "Work Queue",       ok: true  },
    { name: "Recovery Engine",        cat: "Recovery",         ok: true  },
    { name: "Recommendation Engine",  cat: "Customer Health",  ok: scheduler?.running ?? false },
  ];

  return (
    <div className="cc-panel cc-engines">
      <div className="cc-panel-title">Motores BUBU</div>
      <ul className="cc-engine-list">
        {engines.map((e) => (
          <li key={e.name} className="cc-engine-row">
            <span className="cc-engine-ic">{Icon.cpu}</span>
            <span className="cc-engine-name">{e.name}</span>
            <span className="cc-engine-status">{Icon.dot(e.ok)}{e.ok ? "Activo" : "Inactivo"}</span>
            <span className="cc-engine-time muted small">{fmtTime(lastByCategory[e.cat])}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Sección: Actividad en vivo ───────────────────────────────────────────────
const ORIGIN_COLOR = { bubu: "var(--accent)", external: "var(--c-ok)", user: "#8b5cf6" };
const TYPE_BADGE   = { vip: "#f59e0b", enterprise: "#3b82f6", smb: "#10b981" };

function evtLabel(type, t) {
  const v = t(`evt.${type}`);
  return v.startsWith("evt.") ? type : v;
}

function shortId(id) {
  if (!id) return null;
  const parts = id.split("-");
  return "#" + parts[parts.length - 1].slice(0, 8);
}

const HEALTH_ARROW_COLOR = { critical: C_CRIT, warning: C_WARN, stable: C_STBL, healthy: C_STBL };

function ActividadVivo({ liveEvents, queue, navigate }) {
  const t     = useT();
  const items = (liveEvents ?? []).slice(0, 10);

  // Lookup customerId → healthStatus desde el queue actual
  const healthMap = {};
  (queue ?? []).forEach(e => { if (e.customerId) healthMap[e.customerId] = e.healthStatus; });

  return (
    <div className="cc-panel cc-live">
      <div className="cc-panel-title cc-panel-title-row">
        Actividad en Vivo
        <button className="cc-panel-link" onClick={() => navigate("/admin/activity")}>Ver toda la actividad →</button>
      </div>
      <ul className="cc-live-list">
        {items.length === 0
          ? <li className="muted small" style={{ padding: "0.5rem 0" }}>Sin actividad reciente</li>
          : items.map((e) => {
              const label      = evtLabel(e.type, t);
              const isOutbound = e.origin === "bubu";
              const isEval     = e.type === "bubu.customer_evaluated";
              const health     = isEval ? (healthMap[e.customer_id] ?? null) : null;
              const arrowColor = health
                ? (HEALTH_ARROW_COLOR[String(health).toLowerCase()] ?? ORIGIN_COLOR[e.origin] ?? "var(--muted)")
                : (ORIGIN_COLOR[e.origin] ?? "var(--muted)");
              return (
                <li key={e.event_id} className="cc-live-row">
                  {/* flecha: color salud del cliente si fue evaluado, si no color de origen */}
                  <span className="live-dir" style={{ color: arrowColor }}>
                    {isOutbound
                      ? <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><line x1="2" y1="8" x2="14" y2="8"/><polyline points="9 3 14 8 9 13"/></svg>
                      : <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><line x1="14" y1="8" x2="2" y2="8"/><polyline points="7 3 2 8 7 13"/></svg>
                    }
                  </span>
                  <div className="cc-live-content">
                    <span className="cc-live-event">
                      {label}
                      {e.type === "bubu.customer_list.requested" && e.metrics?.programs?.length > 0
                        ? <span className="cc-live-cname"> · {e.metrics.programs.map((p) => p.program).join(", ")}</span>
                        : e.type === "bubu.customer_list.response"
                          ? (() => {
                              const progs = e.metrics?.programs ?? [];
                              const ok    = progs.filter(p => p.status === "SUCCESS").length;
                              const fail  = progs.filter(p => p.status === "FAILED").length;
                              return (
                                <>
                                  {ok   > 0 && <span className="cc-live-cname"> · {ok} CHH</span>}
                                  {fail > 0 && <span style={{ color: "var(--c-warn)", fontWeight: 500 }}> · {fail} error{fail > 1 ? "es" : ""}</span>}
                                </>
                              );
                            })()
                          : <>
                              {e.program_type && (
                                <span className="live-badge" style={{ color: TYPE_BADGE[e.program_type] }}>
                                  {e.program_type.toUpperCase()}
                                </span>
                              )}
                              {e.customer_name && <span className="cc-live-cname"> · {e.customer_name}</span>}
                            </>
                      }
                    </span>
                    <span className="cc-live-desc muted small">
                      {e.source}
                      {e.beat_id   && <span className="live-ref-id"> · REQ {shortId(e.beat_id)}</span>}
                      {e.source_id && <span className="live-ref-id"> · ↳ {shortId(e.source_id)}</span>}
                    </span>
                  </div>
                  <span className="cc-live-time muted small">{fmtTime(e.timestamp)}</span>
                </li>
              );
            })}
      </ul>
    </div>
  );
}

// ── Sección: Casos generados ─────────────────────────────────────────────────
function CasosGenerados({ queue, customers, navigate }) {
  const t = useT();
  const top = [...(queue ?? [])]
    .sort((a, b) => new Date(b.evaluationDate ?? 0) - new Date(a.evaluationDate ?? 0))
    .slice(0, 12);
  const scoreMap = {};
  (customers ?? []).forEach((c) => { scoreMap[c.id] = c; });


  return (
    <div className="cc-panel cc-cases">
      <div className="cc-panel-title cc-panel-title-row">
        Casos Generados <span className="cc-panel-sub">Nuevos riesgos detectados</span>
        <button className="cc-panel-link" onClick={() => navigate("/admin/work-queue")}>Ver todos los casos →</button>
      </div>
      <table className="cc-table cc-cases-table">
        <thead>
          <tr><th>{t("wq.col.customer")}</th><th>{t("wq.col.health")}</th><th>{t("wq.col.reason")}</th><th>{t("wq.col.priority")}</th><th>{t("wq.col.owner")}</th><th>{t("wq.col.detected")}</th></tr>
        </thead>
        <tbody>
          {top.length === 0
            ? <tr><td colSpan={6} className="muted">Sin casos en cola</td></tr>
            : top.map((e) => {
                const owner = e.assignedExecutive ?? e.portfolioOwner ?? null;
                const summary = e.recommendationSummary ?? "—";
                const shortSummary = summary.length > 55 ? summary.slice(0, 55) + "…" : summary;
                const hkey = String(e.healthStatus ?? "stable").toLowerCase();
                const pkey = String(e.priority ?? "low").toLowerCase();
                return (
                  <tr key={e.customerId}>
                    <td><strong className="cc-case-name">{e.customerName}</strong></td>
                    <td>
                      <span className="cc-dot-health">
                        <span className={`cc-dot cc-dot-${hkey}`} />
                        <span className="cc-dot-lbl">{t(`wq.health.${hkey}`)}</span>
                      </span>
                    </td>
                    <td className="cc-case-reason muted small">{shortSummary}</td>
                    <td><span className={`wq-prio wq-prio-${pkey}`}>{t(`wq.priority.${pkey}`)}</span></td>
                    <td className="muted small">{owner ?? <span className="muted">—</span>}</td>
                    <td className="cc-live-time muted small">{fmtTime(e.evaluationDate)}</td>
                  </tr>
                );
              })}
        </tbody>
      </table>
    </div>
  );
}

// ── Dashboard principal ──────────────────────────────────────────────────────
export default function Dashboard() {
  const navigate = useNavigate();
  const [d, setD] = useState(null);

  // Datos rápidos: scheduler, cola, beats, eventos (cada 15s)
  const loadFast = useCallback(async () => {
    const safe = (p) => p.catch(() => undefined);
    const [queue, scheduler, activity, beats, liveEvents] = await Promise.all([
      safe(request("/api/admin/work-queue")),
      safe(request("/api/admin/scheduler")),
      safe(request("/api/admin/activity/recent?limit=20")),
      safe(getRecentBeats(8)),
      safe(getRecentEvents(20)),
    ]);
    setD((prev) => prev ? ({
      ...prev,
      queue:      Array.isArray(queue) ? queue : prev.queue,
      scheduler:  scheduler ?? prev.scheduler,
      activity:   { items: Array.isArray(activity) ? activity : (activity?.items ?? prev.activity?.items ?? []) },
      beats:      Array.isArray(beats) ? beats : prev.beats,
      liveEvents: Array.isArray(liveEvents) ? liveEvents : prev.liveEvents,
    }) : prev);
  }, []);

  // Datos lentos: clientes, programas, health, provider (cada 60s)
  const loadSlow = useCallback(async () => {
    const safe = (p) => p.catch(() => undefined);
    const [programs, health, customers, provider, mockStatus, mock2Status] = await Promise.all([
      safe(request("/api/admin/programs")),
      safe(request("/api/admin/platform-health")),
      safe(request("/api/customers")),
      safe(request("/api/provider")),
      safe(request("/api/admin/scheduler/mock")),
      safe(request("/api/admin/mock-events/status")),
    ]);
    setD((prev) => ({
      ...(prev ?? {}),
      programs:     programs ?? prev?.programs ?? [],
      health:       health ?? prev?.health ?? null,
      customers:    Array.isArray(customers) ? customers : (customers?.customers ?? prev?.customers ?? []),
      provider:     provider ?? prev?.provider ?? null,
      mockEnabled:  mockStatus?.mockEnabled ?? prev?.mockEnabled ?? false,
      mock2Running: mock2Status?.running ?? prev?.mock2Running ?? false,
    }));
  }, []);

  const load = useCallback(async () => {
    await Promise.all([loadFast(), loadSlow()]);
  }, [loadFast, loadSlow]);

  async function handleProviderChange(id) {
    try {
      const updated = await request("/api/provider", { method: "POST", body: JSON.stringify({ id }), headers: { "Content-Type": "application/json" } });
      setD((prev) => ({ ...prev, provider: updated }));
    } catch { /* no-op */ }
  }

  async function handleToggleScheduler() {
    const running = d?.scheduler?.running;
    try {
      await request(`/api/admin/scheduler/${running ? "stop" : "start"}`, { method: "POST" });
      const scheduler = await request("/api/admin/scheduler");
      setD((prev) => ({ ...prev, scheduler }));
    } catch { /* no-op */ }
  }

  async function handleFrequencyChange(tickMs) {
    try {
      const scheduler = await request("/api/admin/scheduler/frequency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickMs }),
      });
      setD((prev) => ({ ...prev, scheduler }));
    } catch { /* no-op */ }
  }

  async function handleToggleMock() {
    try {
      const { mockEnabled } = await request("/api/admin/scheduler/mock/toggle", { method: "POST" });
      setD((prev) => ({ ...prev, mockEnabled }));
    } catch { /* no-op */ }
  }

  async function handleToggleMock2() {
    try {
      const { running } = await request("/api/admin/mock-events/toggle", { method: "POST" });
      setD((prev) => ({ ...prev, mock2Running: running }));
    } catch { /* no-op */ }
  }

  useEffect(() => {
    load(); // carga inicial completa
    const fastId = setInterval(loadFast, POLL_FAST_MS);
    const slowId = setInterval(loadSlow, POLL_SLOW_MS);
    return () => { clearInterval(fastId); clearInterval(slowId); };
  }, [load, loadFast, loadSlow]);

  if (!d) return <div className="cc-loading"><span className="bubu-task-spin" /> Cargando Centro de Control…</div>;

  return (
    <div className="cc-root">
      {/* Fila 1: AI Agente */}
      <EstadoGeneral scheduler={d.scheduler} health={d.health} activity={d.activity} provider={d.provider} onProviderChange={handleProviderChange} onRefresh={load} onToggleScheduler={handleToggleScheduler} onFrequencyChange={handleFrequencyChange} mockEnabled={d.mockEnabled} onToggleMock={handleToggleMock} mock2Running={d.mock2Running} onToggleMock2={handleToggleMock2} />

      {/* Fila 2: Pipeline de Inteligencia BUBU */}
      <PipelineBubu queue={d.queue} liveEvents={d.liveEvents} />

      {/* Fila 3: Programas + Cola de atención */}
      <div className="cc-top-bar">
        <div className="cc-right-col" style={{ flex: 1 }}>
          <div className="cc-right-row">
            <ProgramasSalud programs={d.programs} queue={d.queue} navigate={navigate} />
            <Pipeline queue={d.queue} scheduler={d.scheduler} />
            <MotoresBubu activity={d.activity} scheduler={d.scheduler} />
            <ActividadVivo liveEvents={d.liveEvents ?? []} queue={d.queue ?? []} navigate={navigate} />
          </div>
        </div>
      </div>

      <div className="cc-grid">
        <CasosGenerados queue={d.queue} customers={d.customers} navigate={navigate} />
      </div>
    </div>
  );
}
