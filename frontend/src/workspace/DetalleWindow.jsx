import { useEffect, useState } from "react";
import { getCustomer, getAnalysis } from "../api.js";
import {
  ConsumoView, FacturacionView, SoporteView, TimelineView, ContratoView, AnalisisView,
  reliableDecline, riskScore, fmtMoney,
} from "./views.jsx";

const PRIMARY = ["Resumen", "Análisis"];
const DETALLE = ["Consumo", "Facturación", "Soporte", "Contrato"];

function MiniChart({ rollup = [] }) {
  const max = Math.max(1, ...rollup.map((r) => r.consumed ?? 0));
  return (
    <div className="spark">
      {rollup.map((r, i) => (
        <div key={i} className={`spark-bar ${r.reliable ? "" : "spark-unreliable"}`}
          style={{ height: `${10 + ((r.consumed ?? 0) / max) * 90}%` }}
          title={`${r.period}: ${r.consumed ?? "sin lectura"}`} />
      ))}
    </div>
  );
}

export default function DetalleWindow({ id }) {
  const [data, setData] = useState(null);
  const [findings, setFindings] = useState(null);
  const [tab, setTab] = useState("Resumen");
  const [error, setError] = useState(null);

  useEffect(() => {
    getCustomer(id).then(setData).catch((e) => setError(e.message));
    getAnalysis(id).then((d) => setFindings(d.findings)).catch(() => setFindings(null));
  }, [id]);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <p className="muted">Cargando…</p>;

  const { history, contract, assessment } = data;
  const dh = history.domain_health;
  const score = riskScore(assessment);
  const scoreClass = score >= 75 ? "crit" : score >= 50 ? "warn" : "ok";
  const decline = reliableDecline(dh.consumption?.rollup_monthly);
  const billing = dh.billing ?? {};
  const openDisputes = (billing.disputes ?? []).filter((d) => (d.status ?? "open") !== "resolved").length;
  const maxOverdue = (billing.invoices ?? []).reduce((m, i) => Math.max(m, i.days_overdue ?? 0), 0);
  const tickets = dh.support?.tickets ?? [];
  const critTickets = tickets.filter((t) => t.severity === "critical" && (t.status ?? "open") !== "resolved").length;
  const slaBreaches = tickets.filter((t) => t.sla_breached).length;
  const meters = (dh.provisioning?.service_points ?? []).flatMap((sp) => sp.meters ?? []).length;

  return (
    <div className="detw">
      <div className="detw-top">
        <div className="detw-title">
          <strong>{history.customer_name}</strong>
          <span className={`badge status-${assessment.status.toLowerCase()}`}>{assessment.status}</span>
          <span className={`badge prio-${assessment.priority.toLowerCase()}`}>{assessment.priority}</span>
        </div>
        <div className="detw-score">
          <span className="muted small">Health Score</span>
          <b className={scoreClass}>{score}</b>
        </div>
      </div>
      <p className="muted small">{history.customer_profile.segment} · {history.customer_profile.account_tier} · AM {history.customer_profile.account_manager} · al {history.as_of}</p>

      <div className="detw-contract">
        <span className="muted small">Contrato actual</span>
        <span>{history.current_contract.product} · {history.current_contract.rate_plan}</span>
        <span className="muted">{history.current_contract.start_date} → {history.current_contract.end_date}</span>
        <b>{fmtMoney(history.current_contract.annual_value)}/año</b>
        <button className="link" onClick={() => setTab("Contrato")}>Ver cláusulas →</button>
      </div>

      <div className="detw-tabs">
        {PRIMARY.map((t) => (
          <button key={t} className={`tab-main${tab === t ? " active" : ""}`} onClick={() => setTab(t)}>{t}</button>
        ))}
        <span className="detw-tabs-sep">Detalles</span>
        {DETALLE.map((t) => (
          <button key={t} className={`tab-detail${tab === t ? " active" : ""}`} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      <div className="detw-tabbody">
        {tab === "Resumen" && (
          <div className="ov">
            <div className="ov-cards">
              <div className="card domain clickable" role="button" tabIndex={0} onClick={() => setTab("Consumo")} onKeyDown={(e) => e.key === "Enter" && setTab("Consumo")}>
                <h4>Consumo <span className="card-go">→</span></h4>
                <MiniChart rollup={dh.consumption?.rollup_monthly} />
                <p className="muted small">Últimos meses · <b className="accent-red">-{decline}%</b> confiable</p>
              </div>
              <div className="card domain clickable" role="button" tabIndex={0} onClick={() => setTab("Facturación")} onKeyDown={(e) => e.key === "Enter" && setTab("Facturación")}>
                <h4>Facturación <span className="card-go">→</span></h4>
                <p>{openDisputes} disputa(s) abierta(s)</p>
                <p>{maxOverdue} días de mora (máx.)</p>
                <p className="muted small">Saldo: {fmtMoney(billing.outstanding_balance)}</p>
              </div>
              <div className="card domain clickable" role="button" tabIndex={0} onClick={() => setTab("Soporte")} onKeyDown={(e) => e.key === "Enter" && setTab("Soporte")}>
                <h4>Soporte <span className="card-go">→</span></h4>
                <p>{critTickets} ticket(s) crítico(s)</p>
                <p>{slaBreaches} incumplimiento(s) de SLA</p>
                {dh.support?.csat_last != null && <p className="muted small">CSAT: {dh.support.csat_last} ({dh.support.csat_trend})</p>}
              </div>
              <div className="card domain clickable" role="button" tabIndex={0} onClick={() => setTab("Contrato")} onKeyDown={(e) => e.key === "Enter" && setTab("Contrato")}>
                <h4>Provisioning <span className="card-go">→</span></h4>
                <p>Renovación: {dh.provisioning?.renewal_date}</p>
                <p>{dh.provisioning?.days_to_renewal} días</p>
                <p className="muted small">{meters} medidor(es) · {history.current_contract.product}</p>
              </div>
            </div>

            <div className="ov-two">
              <section className="card">
                <h3>Análisis</h3>
                {findings ? (
                  <>
                    <p className="anal-summary">{findings.summary}</p>
                    {findings.root_cause?.explanation && <p className="muted small">{findings.root_cause.explanation}</p>}
                    {findings.recommendations?.immediate?.length > 0 && (
                      <>
                        <h5>Acciones inmediatas</h5>
                        <ul className="ck">{findings.recommendations.immediate.slice(0, 3).map((a, i) => <li key={i}>✓ {a}</li>)}</ul>
                      </>
                    )}
                    <button className="link" onClick={() => setTab("Análisis")}>Ver análisis completo →</button>
                  </>
                ) : <p className="muted small">Sin análisis IA. Ejecuta la revisión del portafolio.</p>}
              </section>

              <section className="card">
                <h3>Timeline</h3>
                <TimelineView timeline={history.timeline} asOf={history.as_of} />
              </section>
            </div>
          </div>
        )}
        {tab === "Análisis" && <AnalisisView findings={findings} />}
        {tab === "Consumo" && <ConsumoView consumption={dh.consumption} />}
        {tab === "Facturación" && <FacturacionView billing={dh.billing} />}
        {tab === "Soporte" && <SoporteView support={dh.support} />}
        {tab === "Contrato" && <ContratoView contract={contract} />}
      </div>
    </div>
  );
}
