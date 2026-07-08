import { useEffect, useRef, useState } from "react";
import { getPipelineStats } from "../api.js";
import { useT } from "../i18n.jsx";

function fmt(n) {
  if (n == null) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

/* ── SVG Icons ────────────────────────────────────────────────────────────── */
const IcListen = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 18v-6a9 9 0 0 1 18 0v6"/>
    <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>
  </svg>
);
const IcMemory = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <ellipse cx="12" cy="5" rx="9" ry="3"/>
    <path d="M21 12c0 1.66-4.03 3-9 3S3 13.66 3 12"/>
    <path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5"/>
  </svg>
);
const IcBrain = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.46 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.84A2.5 2.5 0 0 1 9.5 2Z"/>
    <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.46 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.84A2.5 2.5 0 0 0 14.5 2Z"/>
  </svg>
);
const IcHealth = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
  </svg>
);
const IcRecommend = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="16" y1="13" x2="8" y2="13"/>
    <line x1="16" y1="17" x2="8" y2="17"/>
  </svg>
);
const IcExecute = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <polyline points="16 11 18 13 22 9"/>
  </svg>
);
const IcChanges = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="23 4 23 10 17 10"/>
    <polyline points="1 20 1 14 7 14"/>
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
  </svg>
);
const IcArrow = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="2" y1="6" x2="10" y2="6"/>
    <polyline points="6 2 10 6 6 10"/>
  </svg>
);
const IcLoop = () => (
  <svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="15 3 15 8 10 8"/>
    <polyline points="5 17 5 12 10 12"/>
    <path d="M3.5 8.5A6.5 6.5 0 0 1 14.5 6l.5 2M5.5 14l-.5-2A6.5 6.5 0 0 0 16.5 11.5"/>
  </svg>
);

/* ── Node ─────────────────────────────────────────────────────────────────── */
function Node({ step, icon, label, count, sub, accent, active, breakdown, pending, pendingLabel }) {
  return (
    <div className={`pip2-node${active ? " pip2-node--active" : ""}`} style={{ "--na": accent }}>
      <span className="pip2-step">{step}</span>
      <div className="pip2-ic">{icon}</div>
      <div className="pip2-lbl">{label}</div>
      <div className="pip2-cnt-row">
        <span className="pip2-cnt">{fmt(count)}</span>
        {pending > 0 && (
          <div className="pip2-pending-badge">
            <span className="ai-dot pulse" />
            {pending} {pendingLabel}
          </div>
        )}
      </div>
      {breakdown ? (
        <div className="pip2-breakdown">
          {breakdown.map(({ label: bl, value, color }) => (
            <span key={bl} className="pip2-breakdown-chip">
              <span style={{ color }}>{fmt(value)}</span> {bl}
            </span>
          ))}
        </div>
      ) : (
        sub && <div className="pip2-sub">{sub}</div>
      )}
    </div>
  );
}

const Arr = () => (
  <div className="pip2-arr" aria-hidden="true">
    <IcArrow />
  </div>
);

/* ── Main component ───────────────────────────────────────────────────────── */
export default function PipelineBubu({ queue = [], liveEvents = [] }) {
  const t = useT();
  const [stats, setStats] = useState(null);
  const loadRef = useRef(null);

  const critical = queue.filter((e) => e.healthStatus === "Critical").length;
  const warning  = queue.filter((e) => e.healthStatus === "Warning").length;
  const healthy  = Math.max(0, queue.length - critical - warning);
  const monitoring = critical + warning + healthy;
  const monitoringBreakdown = [
    { label: t("wq.health.critical"), value: critical, color: "#ef4444" },
    { label: t("wq.health.warning"),  value: warning,  color: "#f59e0b" },
    { label: t("wq.health.stable"),   value: healthy,  color: "#22c55e" },
  ];

  useEffect(() => {
    let alive = true;
    const load = () =>
      getPipelineStats().then(d => {
        if (!alive) return;
        setStats(d);
      }).catch(() => {});
    loadRef.current = load;
    load();
    const id = setInterval(load, 30_000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  // Cuando Dashboard detecta eventos nuevos (el primer evento cambia),
  // refrescar las stats del pipeline sin esperar el ciclo de 30s.
  // Comparamos el event_id del más reciente, no la longitud (que siempre es 20).
  const prevTopEventRef = useRef(null);
  useEffect(() => {
    const topId = liveEvents[0]?.event_id ?? null;
    if (topId && topId !== prevTopEventRef.current) {
      prevTopEventRef.current = topId;
      loadRef.current?.();
    }
  }, [liveEvents]);

  const s = stats;

  return (
    <div className="pip2-root">
      <div className="pip2-header">
        <span className="pip2-title">{t("pipeline.title")}</span>
        <span className="pip2-loop-label"><IcLoop /> {t("pip.loop")}</span>
      </div>

      <div className="pip2-row">
        <Node step="1" icon={<IcListen />}    label={t("pip.1.label")} count={s?.eventos.total} accent="#3b82f6" sub={t("pip.1.sub")} pending={s?.eventos?.pending} pendingLabel={t("pip.pending")} />
        <Arr />
        <Node step="2" icon={<IcMemory />}    label={t("pip.2.label")} count={s?.clientes.total}         accent="#8b5cf6" sub={t("pip.2.sub")} />
        <Arr />
        <Node step="3" icon={<IcBrain />}     label={t("pip.3.label")} count={s?.hallazgos.total}        accent="#06b6d4" sub={t("pip.3.sub")} active />
        <Arr />
        <Node step="4" icon={<IcHealth />}    label={t("pip.4.label")} count={s?.healthDecisions?.total} accent="#f59e0b" sub={t("pip.4.sub")} />
        <Arr />
        <Node step="5" icon={<IcRecommend />} label={t("pip.5.label")} count={s?.cola.total}             accent="#f97316" sub={t("pip.5.sub")} />
        <Arr />
        <Node step="6" icon={<IcChanges />}   label={t("pip.7.label")} count={monitoring}                accent="#6366f1" breakdown={monitoringBreakdown} />
        <Arr />
        <Node step="7" icon={<IcExecute />}   label={t("pip.6.label")} count={s?.asignados.total}        accent="#10b981" sub={t("pip.6.sub")} />
        <div className="pip2-loop-return" aria-label="Loops back to step 1">
          <IcLoop />
          <span>① LISTEN</span>
        </div>
      </div>
    </div>
  );
}
