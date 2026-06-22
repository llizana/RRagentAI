/** Vistas reutilizables del detalle del cliente (tabs y ventanas de datos). */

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

/* ---------- Consumo ---------- */
export function ConsumoView({ consumption }) {
  const rollup = consumption?.rollup_monthly ?? [];
  const max = Math.max(1, ...rollup.map((r) => r.consumed ?? 0));
  const decline = reliableDecline(rollup);
  return (
    <div className="dv">
      <div className="dv-row">
        <div className="dv-metric"><b className="accent-red">-{decline}%</b><span>caída confiable</span></div>
        <div className="dv-metric"><b>{consumption?.baseline_monthly ?? "—"}</b><span>baseline ({consumption?.unit})</span></div>
      </div>
      <div className="dv-chart">
        {rollup.map((r, i) => (
          <div key={i} className="dvc-col" title={`${r.period}: ${r.consumed ?? "sin lectura"}${r.reliable ? "" : " (no confiable)"}`}>
            <div className={`dvc-bar ${r.reliable ? "" : "unrel"}`} style={{ height: `${10 + ((r.consumed ?? 0) / max) * 90}%` }} />
            <span className="dvc-lbl">{r.period?.slice(5)}</span>
          </div>
        ))}
      </div>
      <p className="muted small">Barras rayadas = lectura no confiable (medidor/acceso)</p>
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
      {support?.csat_last != null && <p className="muted small">CSAT: {support.csat_last} ({support.csat_trend})</p>}
      {tickets.length === 0 && <p className="muted">Sin tickets.</p>}
      {tickets.map((t) => (
        <div key={t.ticket_id} className="dv-card">
          <div className="dv-card-h">
            <strong>{t.ticket_id}</strong>
            <span className={`tag ${t.severity}`}>{t.severity}</span>
            {t.sla_breached && <span className="tag crit">SLA breach</span>}
          </div>
          <div>{t.subject} · <span className="muted">{t.category}</span></div>
          <div className="muted small">SLA {t.sla_actual_hours}/{t.sla_target_hours}h · {t.status}</div>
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
  if (!findings) return <p className="muted">Sin análisis de la IA. Ejecuta la revisión del portafolio.</p>;
  const rc = findings.root_cause ?? {};
  const cr = findings.contract_review ?? {};
  const pr = findings.policy_review ?? {};
  const rec = findings.recommendations ?? {};
  return (
    <div className="dv">
      {findings.summary && <p className="anal-summary">{findings.summary}</p>}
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
