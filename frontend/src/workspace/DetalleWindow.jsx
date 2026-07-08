import { useEffect, useState } from "react";
import { getCustomer, getAnalysis } from "../api.js";
import { TimelineView, AnalisisView, AccionesView, MiniBarChart, periodShort, reliableDecline, riskScore, fmtMoney } from "./views.jsx";
import { useT } from "../i18n.jsx";

const PRIMARY = [["Resumen", "tab.summary"], ["Análisis", "tab.analysis"], ["Acciones", "tab.actions"]];
const PIZARRA = ["consumo", "facturacion", "soporte", "timeline", "provisioning", "analisis", "evidencia"];

export default function DetalleWindow({ id, onOpen, assignedTo, initialTab }) {
  const t = useT();
  const [data, setData] = useState(null);
  const [findings, setFindings] = useState(null);
  const [tab, setTab] = useState(initialTab ?? "Resumen");

  useEffect(() => { if (initialTab) setTab(initialTab); }, [initialTab]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    // Retry up to 3 veces con backoff por si el backend aún está iniciando
    const fetchCustomer = (attempt = 0) =>
      getCustomer(id)
        .then((d) => { if (!cancelled) setData(d); })
        .catch((e) => {
          if (cancelled) return;
          if (attempt < 3) setTimeout(() => fetchCustomer(attempt + 1), 1500 * (attempt + 1));
          else setError(e.message);
        });
    fetchCustomer();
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
    return () => { cancelled = true; clearInterval(timer); };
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
  const nextBestAction = findings?.recommendations?.immediate?.[0] ?? findings?.recommendations?.short_term?.[0] ?? null;

  return (
    <div className="detw">
      <div className="detw-header">
        <div className="detw-id-card">
          <div className="detw-title-name">
            <strong>{history.customer_name}</strong>
            <span className="detw-account-row">
              <span className="muted small">{t("common.account_id")}:</span>
              <span className="detw-account-chip">{id}</span>
            </span>
          </div>
          <p className="muted small">{history.customer_profile.segment} · {history.customer_profile.account_tier} · AM {history.customer_profile.account_manager} · {t("detail.at", { date: history.as_of })}</p>
          <p className="muted small">{t("recovery.assigned")}: <strong>{assignedTo || t("recovery.unassigned")}</strong></p>
        </div>

        <div className="detw-status-card">
          <div className="detw-metrics">
            <span className="muted small">{t("detail.health_score")}</span>
            <b className={`detw-score-num ${scoreClass}`}>{score}</b>
            <span className={`wq-health wq-health-${String(assessment.status ?? "stable").toLowerCase()}`}>
              {t(`wq.health.${String(assessment.status ?? "stable").toLowerCase()}`)}
            </span>
            <span className="muted small" style={{marginTop: "0.4rem"}}>{t("badge.prio.label")}</span>
            <span className={`wq-prio wq-prio-${assessment.priority.toLowerCase()}`}>
              {t(`wq.priority.${assessment.priority.toLowerCase()}`)}
            </span>
          </div>
        </div>
      </div>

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

      <div className="detw-tabs" role="tablist">
        {PRIMARY.map(([val, key]) => (
          <button key={val} role="tab" aria-selected={tab === val} className={`tab-main${tab === val ? " active" : ""}`} onClick={() => setTab(val)}>{t(key)}</button>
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
                <h4>{t("panel.provisioning")} <svg className="card-go" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></h4>
                <p>{t("card.prov.renewal", { date: dh.provisioning?.renewal_date })}</p>
                <p>{t("card.prov.days", { n: dh.provisioning?.days_to_renewal })}</p>
                <p className="muted small">{t("card.prov.meters", { n: meters })} · {history.current_contract.product}</p>
              </div>
              <div className="card domain clickable" role="button" tabIndex={0} onClick={() => openData("consumo")} onKeyDown={(e) => e.key === "Enter" && openData("consumo")}>
                <h4>{t("panel.consumo")} <svg className="card-go" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></h4>
                <MiniBarChart rollup={dh.consumption?.rollup_monthly} unit={dh.consumption?.unit} />
                <p className="muted small">{t("card.consumo.caption", { range: consumoRange, unit: dh.consumption?.unit })}<b className="accent-red">-{decline}%</b> {t("card.consumo.reliable")}</p>
              </div>
              <div className="card domain clickable" role="button" tabIndex={0} onClick={() => openData("facturacion")} onKeyDown={(e) => e.key === "Enter" && openData("facturacion")}>
                <h4>{t("panel.facturacion")} <svg className="card-go" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></h4>
                <p>{t("card.fact.disputes", { n: openDisputes })}</p>
                <p>{t("card.fact.overdue", { n: maxOverdue })}</p>
                <p className="muted small">{t("card.fact.balance", { v: fmtMoney(billing.outstanding_balance) })}</p>
              </div>
              <div className="card domain clickable" role="button" tabIndex={0} onClick={() => openData("soporte")} onKeyDown={(e) => e.key === "Enter" && openData("soporte")}>
                <h4>{t("panel.soporte")} <svg className="card-go" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></h4>
                <p>{t("card.sup.tickets", { n: critTickets })}</p>
                <p title={t("card.sup.sla_tip")}>{t("card.sup.sla", { n: slaBreaches })}</p>
                {dh.support?.csat_last != null && <p className="muted small">CSAT: {dh.support.csat_last} ({dh.support.csat_trend})</p>}
              </div>
            </div>

            <div className="ov-two">
              <section className="card">
                <h3>
                  {t("analysis.title")}
                  {findings?.heuristic_only && !findings?.root_cause?.explanation && !findings?.recommendations?.immediate?.length && (
                    <span className="anal-pending">{t("analysis.pending")}</span>
                  )}
                </h3>
                {findings ? (
                  <>
                    <p className="anal-summary">{findings.summary}</p>
                    {findings.root_cause?.explanation && <p className="muted small">{findings.root_cause.explanation}</p>}
                    <button className="link" onClick={() => setTab("Análisis")}>{t("analysis.see_full")}</button>
                  </>
                ) : <p className="muted small">{t("analysis.none")}</p>}
              </section>

              <section className="card">
                <h3>{t("timeline.title")}</h3>
                <TimelineView timeline={history.timeline} asOf={history.as_of} />
              </section>
            </div>
          </div>
        )}
        {tab === "Acciones" && <AccionesView findings={findings} />}
        {tab === "Análisis" && (
          <>
            {findings?.heuristic_only && !findings?.root_cause?.explanation && (
              <div className="anal-run-bar">
                <span className="muted small">{t("analysis.pending_desc")}</span>
              </div>
            )}
            <AnalisisView findings={findings} />
          </>
        )}
      </div>
    </div>
  );
}
