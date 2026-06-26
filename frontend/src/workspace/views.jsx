/** Vistas reutilizables del detalle del cliente (tabs y ventanas de datos). */
import { useT } from "../i18n.jsx";

export const fmtMoney = (n) => (typeof n === "number" ? `$${n.toLocaleString("en-US")}` : "—");
export const fmtM = (n) => (typeof n === "number" ? `$${(n / 1_000_000).toFixed(2)}M` : "—");

export function reliableDecline(rollup = []) {
  const pts = rollup.filter((r) => r.reliable && typeof r.consumed === "number");
  if (pts.length < 2) return 0;
  return Math.round(((pts[0].consumed - pts[pts.length - 1].consumed) / pts[0].consumed) * 100);
}

export function riskScore(assessment) {
  const base = assessment?.status === "Critical" ? 82 : assessment?.status === "Warning" ? 55 : 28;
  const sig = (assessment?.signals ?? []).filter((s) => s.severity !== "low").length;
  return Math.min(99, base + sig * 3);
}

const IMPACT = { positive: "▲", negative: "▼", neutral: "■" };

/* ---------- Consumo (gráfico de líneas) ---------- */
const MES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
export const monthLabel = (p) => MES[(Number(String(p ?? "").slice(5, 7)) || 0) - 1] ?? String(p ?? "").slice(5);
const monthYear = (p) => `${monthLabel(p)} ${String(p ?? "").slice(0, 4)}`;
export const periodShort = (p) => `${monthLabel(p)} '${String(p ?? "").slice(2, 4)}`;

/** Mini gráfico de barras con escala y meses (preview en la tarjeta de Consumo). */
export function MiniBarChart({ rollup = [], unit = "" }) {
  const vals = rollup.map((r) => r.consumed).filter((v) => typeof v === "number");
  const max = Math.max(1, ...vals);
  const niceMax = Math.max(100, Math.ceil(max / 100) * 100);
  const W = 260, H = 100, padL = 32, padR = 6, padT = 8, padB = 16;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const n = Math.max(1, rollup.length);
  const slot = plotW / n;
  const bw = slot * 0.6;
  const yFor = (v) => padT + (1 - v / niceMax) * plotH;
  const ticks = [0, niceMax / 2, niceMax];
  return (
    <svg className="minibar" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
      {ticks.map((t, k) => (
        <g key={k}>
          <line className="mb-grid" x1={padL} y1={yFor(t)} x2={W - padR} y2={yFor(t)} />
          <text className="mb-y" x={padL - 4} y={yFor(t) + 3} textAnchor="end">{t.toLocaleString("en-US")}</text>
        </g>
      ))}
      {rollup.map((r, i) => {
        const x = padL + slot * i + (slot - bw) / 2;
        const h = r.consumed == null ? 0 : (r.consumed / niceMax) * plotH;
        return (
          <g key={i}>
            {r.consumed != null && (
              <rect className={`mb-bar ${r.reliable ? "" : "unrel"}`} x={x} y={padT + plotH - h} width={bw} height={Math.max(1, h)} rx="1.5">
                <title>{`${monthYear(r.period)}: ${r.consumed.toLocaleString("en-US")} ${unit}${r.reliable ? "" : " (no confiable)"}`}</title>
              </rect>
            )}
            <text className="mb-x" x={x + bw / 2} y={H - 5} textAnchor="middle">{monthLabel(r.period)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function ConsumoView({ consumption }) {
  const rollup = consumption?.rollup_monthly ?? [];
  const unit = consumption?.unit ?? "";
  const decline = reliableDecline(rollup);
  const vals = rollup.map((r) => r.consumed).filter((v) => typeof v === "number");
  const max = Math.max(1, ...vals);
  const niceMax = Math.max(200, Math.ceil(max / 200) * 200);

  // Geometría del SVG (viewBox fijo, escala al ancho del contenedor).
  const W = 360, H = 196, padL = 44, padR = 14, padT = 22, padB = 30;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const n = rollup.length;
  const xFor = (i) => padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const yFor = (v) => padT + (1 - v / niceMax) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(niceMax * f));

  const pts = rollup.map((r, i) => ({ i, x: xFor(i), y: r.consumed == null ? null : yFor(r.consumed), v: r.consumed, reliable: r.reliable, period: r.period }));
  let d = "", pen = false;
  pts.forEach((p) => { if (p.y == null) { pen = false; return; } d += `${pen ? "L" : "M"}${p.x},${p.y} `; pen = true; });

  return (
    <div className="dv">
      <div className="dv-row">
        <div className="dv-metric"><b className="accent-red">-{decline}%</b><span>caída confiable</span></div>
        <div className="dv-metric"><b>{consumption?.baseline_monthly ?? "—"}</b><span>baseline ({unit})</span></div>
      </div>
      <p className="dv-chart-title">Tendencia de Consumo · {n} meses</p>
      <svg className="linechart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        {/* unidad del eje Y */}
        <text className="lc-axis-unit" x={padL - 6} y={padT - 9} textAnchor="end">{unit}</text>
        {ticks.map((t, k) => (
          <g key={k}>
            <line className="lc-grid" x1={padL} y1={yFor(t)} x2={W - padR} y2={yFor(t)} />
            <text className="lc-ylabel" x={padL - 6} y={yFor(t) + 3} textAnchor="end">{t.toLocaleString("en-US")}</text>
          </g>
        ))}
        <path className="lc-line" d={d.trim()} />
        {pts.map((p) =>
          p.y == null ? (
            <circle key={p.i} className="lc-noread" cx={p.x} cy={padT + plotH} r={3.2}><title>{`${monthYear(p.period)}: sin lectura`}</title></circle>
          ) : (
            <g key={p.i}>
              <circle className={`lc-dot ${p.reliable ? "" : "unrel"}`} cx={p.x} cy={p.y} r={p.reliable ? 3.4 : 3.8}>
                <title>{`${monthYear(p.period)}: ${p.v.toLocaleString("en-US")} ${unit}${p.reliable ? "" : " (no confiable)"}`}</title>
              </circle>
              <text className={`lc-vlabel ${p.reliable ? "" : "unrel"}`} x={p.x} y={p.y - 7} textAnchor="middle">{p.v.toLocaleString("en-US")}</text>
            </g>
          )
        )}
        {pts.map((p) => (
          <text key={`x${p.i}`} className="lc-xlabel" x={p.x} textAnchor="middle">
            <tspan x={p.x} y={H - 13}>{monthLabel(p.period)}</tspan>
            <tspan x={p.x} y={H - 4}>'{String(p.period ?? "").slice(2, 4)}</tspan>
          </text>
        ))}
      </svg>
      <p className="muted small">Cada punto muestra el consumo en {unit}. Punto rojo hueco = lectura no confiable · ○ = sin lectura.</p>
    </div>
  );
}

/* ---------- Facturación ---------- */
export function FacturacionView({ billing }) {
  const invoices = billing?.invoices ?? [];
  const disputes = billing?.disputes ?? [];
  return (
    <div className="dv">
      <div className="dv-row">
        <div className="dv-metric"><b className="accent-red">{fmtMoney(billing?.outstanding_balance)}</b><span>saldo pendiente</span></div>
        <div className="dv-metric"><b>{disputes.length}</b><span>disputa(s)</span></div>
        <div className="dv-metric"><b>{billing?.avg_payment_delay_days ?? 0}d</b><span>retraso medio</span></div>
      </div>
      <h5>Facturas</h5>
      <table className="dv-table">
        <thead><tr><th>ID</th><th>Vence</th><th>Monto</th><th>Estado</th><th>Mora</th></tr></thead>
        <tbody>
          {invoices.map((i) => (
            <tr key={i.invoice_id}>
              <td>{i.invoice_id}</td><td>{i.due_date}</td><td>{fmtMoney(i.amount)}</td>
              <td><span className={`tag ${i.status}`}>{i.status}</span></td><td>{i.days_overdue || 0}d</td>
            </tr>
          ))}
        </tbody>
      </table>
      {disputes.length > 0 && <>
        <h5>Disputas</h5>
        {disputes.map((d) => (
          <div key={d.dispute_id} className="dv-card">
            <strong>{d.dispute_id}</strong> · {fmtMoney(d.amount)} · <span className="muted">{d.reason}</span>
            <div className="muted small">factura {d.invoice_id} · {d.charge_type} · {d.status}</div>
          </div>
        ))}
      </>}
    </div>
  );
}

/* ---------- Soporte ---------- */
export function SoporteView({ support }) {
  const tickets = support?.tickets ?? [];
  return (
    <div className="dv">
      <p className="dv-legend">
        <b>SLA</b> (Service Level Agreement): tiempo de respuesta comprometido por contrato; «incumplido» = se superó ese objetivo.{" "}
        <b>CSAT</b>: satisfacción del cliente (escala 1–5).
      </p>
      {support?.csat_last != null && <p className="muted small">CSAT: {support.csat_last} ({support.csat_trend})</p>}
      {tickets.length === 0 && <p className="muted">Sin tickets.</p>}
      {tickets.map((t) => (
        <div key={t.ticket_id} className="dv-card">
          <div className="dv-card-h">
            <strong>{t.ticket_id}</strong>
            <span className={`tag ${t.severity}`}>{t.severity}</span>
            {t.sla_breached && <span className="tag crit" title="Se superó el tiempo de respuesta comprometido (SLA)">SLA incumplido</span>}
          </div>
          <div>{t.subject} · <span className="muted">{t.category}</span></div>
          <div className="muted small" title="Tiempo real de respuesta frente al objetivo comprometido (SLA)">
            Respondido en {t.sla_actual_hours}h de un objetivo de {t.sla_target_hours}h
            {t.sla_breached ? <span className="accent-red"> · ✗ incumplido</span> : <span className="accent-ok"> · ✓ cumplido</span>} · {t.status}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Timeline ---------- */
export function TimelineView({ timeline = [], asOf }) {
  return (
    <ul className="dv-timeline">
      {timeline.map((e, i) => {
        const future = (e.timestamp ?? "").slice(0, 10) > (asOf ?? "");
        return (
          <li key={e.event_id ?? i} className={future ? "fut" : ""}>
            <span className="t-date">{(e.timestamp ?? "").slice(0, 10)}</span>
            <span className={`t-impact imp-${e.impact ?? "neutral"}`}>{IMPACT[e.impact] ?? "■"}</span>
            <span className={`t-domain d-${(e.domain ?? "").toLowerCase()}`}>{e.domain}</span>
            <span className="t-event">{e.title}{future && <em className="t-scheduled"> · programado</em>}</span>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- Contrato ---------- */
export function ContratoView({ contract }) {
  return contract ? <pre className="md">{contract}</pre> : <p className="muted">Sin contrato.</p>;
}

/* ---------- Provisioning (contrato + renovación + medidores) ---------- */
function noticeDeadline(renewal, days) {
  if (!renewal || days == null) return null;
  const d = new Date(`${renewal}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}
export function ProvisioningView({ history, contract }) {
  const c = history?.current_contract ?? {};
  const p = history?.domain_health?.provisioning ?? {};
  const sps = p.service_points ?? [];
  const meters = sps.flatMap((sp) => sp.meters ?? []);
  const deadline = noticeDeadline(p.renewal_date, p.notice_period_days);
  return (
    <div className="dv">
      <section className="card pv-card">
        <h5>Contrato actual</h5>
        <div className="pv-grid">
          <div><span>Producto</span><b>{c.product ?? "—"}</b></div>
          <div><span>Plan tarifario</span><b>{c.rate_plan ?? "—"}</b></div>
          <div><span>Vigencia</span><b>{c.start_date} → {c.end_date}</b></div>
          <div><span>Valor anual</span><b>{fmtMoney(c.annual_value)}</b></div>
          <div><span>ID contrato</span><b>{c.contract_id ?? "—"}</b></div>
        </div>
      </section>

      <section className="card pv-card">
        <h5>Renovación</h5>
        <div className="pv-grid">
          <div><span>Fecha de renovación</span><b className="accent">{p.renewal_date ?? "—"}</b></div>
          <div><span>Faltan</span><b>{p.days_to_renewal != null ? `${p.days_to_renewal} días` : "—"}</b></div>
          <div><span>Auto-renovación</span><b>{p.auto_renew ? "Sí" : "No"}</b></div>
          <div><span>Aviso previo</span><b>{p.notice_period_days != null ? `${p.notice_period_days} días` : "—"}</b></div>
          {deadline && <div><span>Fecha límite de aviso</span><b className="warn">{deadline}</b></div>}
        </div>
      </section>

      {meters.length > 0 && (
        <section className="card pv-card">
          <h5>Puntos de servicio · {meters.length} medidor(es)</h5>
          <ul className="pv-meters">
            {sps.map((sp) => (
              <li key={sp.service_point_id}>
                <b>{sp.service_point_id}</b> · {sp.address}
                <div className="muted small">{(sp.meters ?? []).map((m) => `${m.meter_id} (${m.type}, ${m.unit})`).join(" · ")}</div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {contract && (
        <section className="card pv-card">
          <h5>Cláusulas del contrato</h5>
          <pre className="md">{contract}</pre>
        </section>
      )}
    </div>
  );
}

/* ---------- Análisis (hallazgos de la IA) ---------- */
function fmtItem(it) {
  if (typeof it === "string") return it;
  if (it?.detail) return `${it.clause ?? it.policy ?? ""}: ${it.detail}`;
  return JSON.stringify(it);
}
function AnalBlock({ title, items, text }) {
  if (!text && !(items?.length)) return null;
  return (
    <div className="anal-block">
      <h5>{title}</h5>
      {text && <p>{text}</p>}
      {items?.length > 0 && <ul>{items.map((it, i) => <li key={i}>{fmtItem(it)}</li>)}</ul>}
    </div>
  );
}
export function AnalisisView({ findings }) {
  const t = useT();
  if (!findings) return <p className="muted">Sin análisis de la IA. Ejecuta la revisión del portafolio.</p>;
  const rc = findings.root_cause ?? {};
  const cr = findings.contract_review ?? {};
  const pr = findings.policy_review ?? {};
  const rec = findings.recommendations ?? {};
  const risks = findings.risk_summary ?? [];
  return (
    <div className="dv">
      {findings.summary && <p className="anal-summary">{findings.summary}</p>}
      {findings.executive_summary && (
        <div className="anal-block">
          <h5>{t("anal.exec")}</h5>
          <p>{findings.executive_summary}</p>
        </div>
      )}
      {risks.length > 0 && (
        <div className="anal-block">
          <h5>{t("anal.risks")}</h5>
          <ul>
            {risks.map((r, i) => (
              <li key={i}><strong>[{r.domain}]</strong> {r.risk} <span className="muted small">({r.severity})</span></li>
            ))}
          </ul>
        </div>
      )}
      <AnalBlock title="Causa raíz" text={rc.explanation} />
      {rc.affected_domains?.length > 0 && <p className="muted small">Dominios afectados: {rc.affected_domains.join(", ")}</p>}
      <AnalBlock title="Evidencia" items={rc.evidence} />
      <AnalBlock title="Cláusulas incumplidas" items={cr.breached_clauses} />
      <AnalBlock title="Obligaciones en riesgo" items={cr.at_risk_obligations} />
      <AnalBlock title="Violaciones de política" items={pr.violations} />
      <AnalBlock title="Acciones inmediatas" items={rec.immediate} />
      <AnalBlock title="Corto plazo" items={rec.short_term} />
      <AnalBlock title="Renovación" items={rec.renewal} />
    </div>
  );
}
