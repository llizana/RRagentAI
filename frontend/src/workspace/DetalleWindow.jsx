import { useEffect, useState } from "react";
import { getCustomer, getAnalysis } from "../api.js";
import { TimelineView, AnalisisView, MiniBarChart, periodShort, reliableDecline, riskScore, fmtMoney } from "./views.jsx";
import { useT } from "../i18n.jsx";
import RecoveryActivities from "../components/recovery/RecoveryActivities.jsx";
import FollowUpManagement from "../components/recovery/FollowUpManagement.jsx";
import RecoveryValidation from "../components/recovery/RecoveryValidation.jsx";

const PRIMARY = [["Resumen", "tab.summary"], ["Análisis", "tab.analysis"]];
const PIZARRA = ["consumo", "facturacion", "soporte", "timeline", "provisioning", "analisis", "evidencia"];

export default function DetalleWindow({ id, onOpen, assignedTo, user }) {
  const t = useT();
  const [data, setData] = useState(null);
  const [findings, setFindings] = useState(null);
  const [tab, setTab] = useState("Resumen");
  const [error, setError] = useState(null);

  useEffect(() => {
    getCustomer(id).then(setData).catch((e) => setError(e.message));
    // Sondea el análisis: el base (heurístico) llega al instante; si aún es
    // heuristic_only, reintenta para captar la mejora del agente IA.
    let tries = 0;
    const load = () =>
      getAnalysis(id)
        .then((d) => {
          setFindings(d.findings);
          if (d.findings && !d.findings.heuristic_only) clearInterval(timer);
        })
        .catch(() => setFindings(null));
    load();
    const timer = setInterval(() => {
      if (++tries > 6) return clearInterval(timer);
      load();
    }, 12000);
    return () => clearInterval(timer);
  }, [id]);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <p className="muted">{t("detail.loading")}</p>;

  const { history, contract, assessment } = data;
  const dh = history.domain_health;
  const score = riskScore(assessment);
  const scoreClass = score >= 75 ? "crit" : score >= 50 ? "warn" : "ok";
  const decline = reliableDecline(dh.consumption?.rollup_monthly);
  const roll = dh.consumption?.rollup_monthly ?? [];
  const consumoRange = roll.length ? `${periodShort(roll[0].period)} – ${periodShort(roll[roll.length - 1].period)}` : "Últimos meses";
  const billing = dh.billing ?? {};
  const openDisputes = (billing.disputes ?? []).filter((d) => (d.status ?? "open") !== "resolved").length;
  const maxOverdue = (billing.invoices ?? []).reduce((m, i) => Math.max(m, i.days_overdue ?? 0), 0);
  const tickets = dh.support?.tickets ?? [];
  const critTickets = tickets.filter((t) => t.severity === "critical" && (t.status ?? "open") !== "resolved").length;
  const slaBreaches = tickets.filter((t) => t.sla_breached).length;
  const meters = (dh.provisioning?.service_points ?? []).flatMap((sp) => sp.meters ?? []).length;
  const openData = (view) => onOpen?.("data", { id, view, title: `${t("panel." + view)} · ${history.customer_name}` }, `data:${view}:${id}`);
  // Recovery Workspace (EPIC-06): la mejor acción siguiente proviene de las
  // recomendaciones ya generadas por BUBU (no se recalcula nada).
  const nextBestAction = findings?.recommendations?.immediate?.[0] ?? findings?.recommendations?.short_term?.[0] ?? null;

  return (
    <div className="detw">
      <div className="detw-top">
        <div className="detw-title">
          <strong>{history.customer_name}</strong>
          <span className={`badge status-${assessment.status.toLowerCase()}`}>{assessment.status}</span>
          <span className={`badge prio-${assessment.priority.toLowerCase()}`}>{assessment.priority}</span>
        </div>
        <div className="detw-score">
          <span className="muted small">{t("detail.health_score")}</span>
          <b className={scoreClass}>{score}</b>
          <span className={`detw-risk ${scoreClass}`}>{score >= 75 ? t("risk.high") : score >= 50 ? t("risk.medium") : t("risk.low")}</span>
        </div>
      </div>
      <p className="muted small">{history.customer_profile.segment} · {history.customer_profile.account_tier} · AM {history.customer_profile.account_manager} · {t("detail.at", { date: history.as_of })}</p>
      <p className="muted small detw-assigned">{t("recovery.assigned")}: <strong>{assignedTo || t("recovery.unassigned")}</strong></p>

      {onOpen && (
        <div className="detw-pizarra">
          <span className="muted small detw-pizarra-label">
            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 2.5H13.5V6.5M6.5 13.5H2.5V9.5M13.5 2.5L9 7M2.5 13.5L7 9" /></svg>
            {t("detail.open_board")}
          </span>
          {PIZARRA.map((v) => (
            <button key={v} onClick={() => openData(v)}>{t("panel." + v)}</button>
          ))}
        </div>
      )}

      <div className="detw-tabs">
        {PRIMARY.map(([val, key]) => (
          <button key={val} className={`tab-main${tab === val ? " active" : ""}`} onClick={() => setTab(val)}>{t(key)}</button>
        ))}
      </div>

      <div className="detw-tabbody">
        {tab === "Resumen" && (
          <div className="ov">
            <div className="detw-nba">
              <span className="detw-nba-label">{t("recovery.nba")}</span>
              <strong>{nextBestAction ?? t("recovery.nba_none")}</strong>
            </div>
            <div className="ov-cards">
              <div className="card domain clickable" role="button" tabIndex={0} onClick={() => openData("provisioning")} onKeyDown={(e) => e.key === "Enter" && openData("provisioning")}>
                <h4>{t("panel.provisioning")} <span className="card-go">→</span></h4>
                <p>{t("card.prov.renewal", { date: dh.provisioning?.renewal_date })}</p>
                <p>{t("card.prov.days", { n: dh.provisioning?.days_to_renewal })}</p>
                <p className="muted small">{t("card.prov.meters", { n: meters })} · {history.current_contract.product}</p>
              </div>
              <div className="card domain clickable" role="button" tabIndex={0} onClick={() => openData("consumo")} onKeyDown={(e) => e.key === "Enter" && openData("consumo")}>
                <h4>{t("panel.consumo")} <span className="card-go">→</span></h4>
                <MiniBarChart rollup={dh.consumption?.rollup_monthly} unit={dh.consumption?.unit} />
                <p className="muted small">{t("card.consumo.caption", { range: consumoRange, unit: dh.consumption?.unit })}<b className="accent-red">-{decline}%</b> {t("card.consumo.reliable")}</p>
              </div>
              <div className="card domain clickable" role="button" tabIndex={0} onClick={() => openData("facturacion")} onKeyDown={(e) => e.key === "Enter" && openData("facturacion")}>
                <h4>{t("panel.facturacion")} <span className="card-go">→</span></h4>
                <p>{t("card.fact.disputes", { n: openDisputes })}</p>
                <p>{t("card.fact.overdue", { n: maxOverdue })}</p>
                <p className="muted small">{t("card.fact.balance", { v: fmtMoney(billing.outstanding_balance) })}</p>
              </div>
              <div className="card domain clickable" role="button" tabIndex={0} onClick={() => openData("soporte")} onKeyDown={(e) => e.key === "Enter" && openData("soporte")}>
                <h4>{t("panel.soporte")} <span className="card-go">→</span></h4>
                <p>{t("card.sup.tickets", { n: critTickets })}</p>
                <p title={t("card.sup.sla_tip")}>{t("card.sup.sla", { n: slaBreaches })}</p>
                {dh.support?.csat_last != null && <p className="muted small">CSAT: {dh.support.csat_last} ({dh.support.csat_trend})</p>}
              </div>
            </div>

            <div className="ov-two">
              <section className="card">
                <h3>{t("analysis.title")} {findings?.heuristic_only && <span className="anal-pending">{t("analysis.pending")}</span>}</h3>
                {findings ? (
                  <>
                    <p className="anal-summary">{findings.summary}</p>
                    {findings.root_cause?.explanation && <p className="muted small">{findings.root_cause.explanation}</p>}
                    {findings.recommendations?.immediate?.length > 0 && (
                      <>
                        <h5>{t("analysis.immediate")}</h5>
                        <ul className="ck">{findings.recommendations.immediate.slice(0, 3).map((a, i) => <li key={i}>✓ {a}</li>)}</ul>
                      </>
                    )}
                    <button className="link" onClick={() => setTab("Análisis")}>{t("analysis.see_full")}</button>
                  </>
                ) : <p className="muted small">{t("analysis.none")}</p>}
              </section>

              <section className="card">
                <h3>{t("timeline.title")}</h3>
                <TimelineView timeline={history.timeline} asOf={history.as_of} />
              </section>
            </div>

            <RecoveryActivities customerId={id} user={user} findings={findings} />
            <FollowUpManagement customerId={id} user={user} />
            <RecoveryValidation customerId={id} user={user} findings={findings} />
          </div>
        )}
        {tab === "Análisis" && <AnalisisView findings={findings} />}
      </div>
    </div>
  );
}
