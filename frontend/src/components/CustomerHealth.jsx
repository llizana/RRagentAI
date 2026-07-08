import { useEffect, useState } from "react";
import { getCustomer } from "../api.js";

const fmtMoney = (n) =>
  typeof n === "number" ? `$${n.toLocaleString("en-US")}` : "—";

const IMPACT = { positive: "▲", negative: "▼", neutral: "■" };

function ConsumptionChart({ rollup = [], unit }) {
  const vals = rollup.map((r) => r.consumed ?? 0);
  if (!vals.length) return null;
  const max = Math.max(...vals, 1);
  return (
    <>
      <div className="spark">
        {rollup.map((r, i) => (
          <div
            key={i}
            className={`spark-bar ${r.reliable ? "" : "spark-unreliable"}`}
            style={{ height: `${10 + ((r.consumed ?? 0) / max) * 90}%` }}
            title={`${r.period}: ${r.consumed ?? "sin lectura"} ${unit ?? ""}${r.reliable ? "" : " (no confiable)"}`}
          />
        ))}
      </div>
      <p className="muted small">Últimos meses ({unit ?? "MWh"}) · barras tenues = lectura no confiable</p>
    </>
  );
}

export default function CustomerHealth({ customerId, onOpenChat, onBack }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getCustomer(customerId).then(setData).catch((e) => setError(e.message));
  }, [customerId]);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <p className="muted">Cargando…</p>;

  const { history, contract, assessment } = data;
  const dh = history.domain_health;
  const billing = dh.billing ?? {};
  const invoices = billing.invoices ?? [];
  const openDisputes = (billing.disputes ?? []).filter((d) => (d.status ?? "open") !== "resolved").length;
  const maxOverdue = invoices.reduce((m, i) => Math.max(m, i.days_overdue ?? 0), 0);
  const tickets = dh.support?.tickets ?? [];
  const openCritical = tickets.filter((t) => t.severity === "critical" && (t.status ?? "open") !== "resolved").length;
  const slaBreaches = tickets.filter((t) => t.sla_breached).length;
  const meters = (dh.provisioning?.service_points ?? []).flatMap((sp) => sp.meters ?? []);

  return (
    <div className="screen">
      <div className="screen-head">
        <div>
          <button className="link" onClick={onBack}>← Portafolio</button>
          <h2>{history.customer_name}</h2>
          <p className="muted">
            {history.customer_profile.segment} · {history.customer_profile.account_tier} ·
            AM {history.customer_profile.account_manager}
            {history.as_of ? ` · al ${history.as_of}` : ""}
          </p>
        </div>
        <div className="head-actions">
          <span className={`badge status-${assessment.status.toLowerCase()}`}>{assessment.status}</span>
          <span className={`badge prio-${assessment.priority.toLowerCase()}`}>{assessment.priority}</span>
          <button className="primary" onClick={() => onOpenChat(customerId)}>Abrir chat</button>
        </div>
      </div>

      <section className="cards-row">
        <div className="card domain">
          <h4>Consumo</h4>
          <ConsumptionChart rollup={dh.consumption?.rollup_monthly} unit={dh.consumption?.unit} />
        </div>
        <div className="card domain">
          <h4>Facturación</h4>
          <p>{openDisputes} disputa(s) abierta(s)</p>
          <p>{maxOverdue} días de mora (máx.)</p>
          <p className="muted small">Saldo: {fmtMoney(billing.outstanding_balance)}</p>
        </div>
        <div className="card domain">
          <h4>Soporte</h4>
          <p>{openCritical} ticket(s) crítico(s)</p>
          <p>{slaBreaches} incumplimiento(s) de SLA</p>
          {dh.support?.csat_last != null && (
            <p className="muted small">CSAT: {dh.support.csat_last} ({dh.support.csat_trend})</p>
          )}
        </div>
        <div className="card domain">
          <h4>Provisioning</h4>
          <p>Renovación: {dh.provisioning?.renewal_date}</p>
          <p>{dh.provisioning?.days_to_renewal} días {dh.provisioning?.auto_renew ? "· auto-renueva" : ""}</p>
          <p className="muted small">{meters.length} medidor(es) · {history.current_contract.product}</p>
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <h3>Timeline</h3>
          <ul className="timeline">
            {[...(history.timeline ?? [])].sort((a, b) =>
              (a.timestamp ?? "").localeCompare(b.timestamp ?? "")
            ).map((e, i) => {
              const today  = new Date().toISOString().slice(0, 10);
              const future = (e.timestamp ?? "").slice(0, 10) > today;
              return (
                <li key={e.event_id ?? i} className={future ? "t-future" : ""}>
                  <span className="t-date">{(e.timestamp ?? e.date ?? "").slice(0, 10)}</span>
                  <span className={`t-impact imp-${e.impact ?? "neutral"}`}>{IMPACT[e.impact] ?? "■"}</span>
                  <span className={`t-domain d-${(e.domain ?? "").toLowerCase()}`}>{e.domain}</span>
                  <span className="t-event">
                    {e.title ?? e.event}
                    {future && <em className="t-scheduled"> · programado</em>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card">
          <h3>Contrato actual</h3>
          <p><strong>{history.current_contract.product}</strong> · {history.current_contract.rate_plan}</p>
          <p>{history.current_contract.start_date} → {history.current_contract.end_date}</p>
          <p>Valor anual: {fmtMoney(history.current_contract.annual_value)}</p>
          {contract && (
            <details>
              <summary>Ver cláusulas</summary>
              <pre className="md">{contract}</pre>
            </details>
          )}
        </section>
      </div>
    </div>
  );
}
