import { useEffect, useState } from "react";
import { getCustomers, getUsage } from "../api.js";
import { getPoolFeed } from "../poolFeed.js";
import { riskScore } from "./views.jsx";
import ProviderSwitch from "../components/ProviderSwitch.jsx";
import ConfigWindow from "./ConfigWindow.jsx";
import { useT } from "../i18n.jsx";

const fmtTime = (t) => new Date(t).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
const fmtM = (n) => (typeof n === "number" ? `$${(n / 1e6).toFixed(2)}M` : "—");
const fmtNum = (n) => (typeof n === "number" ? n.toLocaleString("en-US") : "0");
const riskClass = (r) => (r >= 75 ? "crit" : r >= 50 ? "warn" : "ok");

/** Centro de BUBU (admin): monitoreo del pool, watchlist, usuarios, tokens, modelos y reglas. */
export default function AdminWindow({ onOpenDetalle, onClaim }) {
  const t = useT();
  const [tab, setTab] = useState("monitoring");
  const [feed, setFeed] = useState(getPoolFeed());
  const [customers, setCustomers] = useState([]);
  const [usage, setUsage] = useState({ total: 0, calls: 0, byModel: {} });

  useEffect(() => {
    const onAct = () => setFeed(getPoolFeed());
    window.addEventListener("bubu-pool-activity", onAct);
    const load = () => {
      getCustomers().then((d) => setCustomers(d.customers)).catch(() => {});
      getUsage().then(setUsage).catch(() => {});
    };
    load();
    const poll = setInterval(load, 12000);
    return () => { window.removeEventListener("bubu-pool-activity", onAct); clearInterval(poll); };
  }, []);

  const watchlist = customers.filter((c) => c.status !== "Stable").sort((a, b) => riskScore(b) - riskScore(a));
  const unowned = customers.filter((c) => !c.assigned_to && (c.status === "Critical" || c.priority === "High")).sort((a, b) => riskScore(b) - riskScore(a));

  // Usuarios y su carga (derivado de las asignaciones).
  const byUser = {};
  for (const c of customers) {
    const o = c.assigned_to || "__free";
    (byUser[o] ??= { count: 0, crit: 0, value: 0 });
    byUser[o].count++;
    if (c.status === "Critical") byUser[o].crit++;
    byUser[o].value += c.annual_value || 0;
  }
  const userRows = Object.entries(byUser).sort((a, b) => (a[0] === "__free" ? 1 : b[1].count - a[1].count));

  const TABS = [
    ["monitoring", t("admin.tab.monitoring"), feed.length],
    ["watchlist", t("admin.tab.watchlist"), watchlist.length],
    ["unowned", t("admin.tab.unowned"), unowned.length],
    ["users", t("admin.tab.users"), Object.keys(byUser).filter((k) => k !== "__free").length],
    ["tokens", t("admin.tab.tokens"), null],
    ["config", t("admin.tab.config"), null],
  ];

  return (
    <div className="adminw">
      <div className="adminw-head">
        <div>
          <strong>{t("admin.title")}</strong>
          <span className="muted small"> · {t("admin.subtitle")}</span>
        </div>
        <div className="adminw-model"><span className="muted small">{t("top.model")}</span><ProviderSwitch /></div>
      </div>

      <div className="adminw-tabs">
        {TABS.map(([k, label, n]) => (
          <button key={k} className={tab === k ? "active" : ""} onClick={() => setTab(k)}>
            {label}{n != null && <span className="adminw-count">{n}</span>}
          </button>
        ))}
      </div>

      <div className="adminw-body">
        {tab === "monitoring" && (
          feed.length === 0 ? <p className="muted small">{t("admin.feed.empty")}</p> : (
            <ul className="adminw-feed">
              {feed.map((f) => (
                <li key={f.id}><span className="af-dot" /><span className="af-label">{f.label}</span><span className="af-time">{fmtTime(f.at)}</span></li>
              ))}
            </ul>
          )
        )}

        {tab === "watchlist" && (
          watchlist.length === 0 ? <p className="muted small">{t("admin.watch.empty")}</p> : (
            <table className="adminw-table"><tbody>
              {watchlist.map((c) => {
                const r = riskScore(c);
                return (
                  <tr key={c.id} className="adminw-row" onClick={() => onOpenDetalle(c.id, c.customer_name)}>
                    <td><span className={`risk-badge ${riskClass(r)}`}>{r}</span></td>
                    <td><strong>{c.customer_name}</strong><div className="muted small">{c.account_tier} · {fmtM(c.annual_value)}</div></td>
                    <td>{c.assigned_to ? <span className="muted small">{c.assigned_to}</span> : <span className="af-free">{t("admin.free")}</span>}</td>
                  </tr>
                );
              })}
            </tbody></table>
          )
        )}

        {tab === "unowned" && (
          unowned.length === 0 ? <p className="muted small">{t("admin.unowned.empty")}</p> : (
            <table className="adminw-table"><tbody>
              {unowned.map((c) => {
                const r = riskScore(c);
                return (
                  <tr key={c.id}>
                    <td><span className={`risk-badge ${riskClass(r)}`}>{r}</span></td>
                    <td className="adminw-clickable" onClick={() => onOpenDetalle(c.id, c.customer_name)}><strong>{c.customer_name}</strong><div className="muted small">{c.account_tier} · {fmtM(c.annual_value)}</div></td>
                    <td onClick={(e) => e.stopPropagation()}><button className="pf-act" onClick={() => onClaim(c.id)}>{t("clientes.take")}</button></td>
                  </tr>
                );
              })}
            </tbody></table>
          )
        )}

        {tab === "users" && (
          <table className="adminw-table"><tbody>
            {userRows.map(([owner, u]) => (
              <tr key={owner}>
                <td><span className="adminw-avatar">{owner === "__free" ? "—" : owner[0]?.toUpperCase()}</span></td>
                <td><strong>{owner === "__free" ? t("admin.unassigned") : owner}</strong><div className="muted small">{fmtM(u.value)}</div></td>
                <td className="muted small">{t("admin.users.load", { n: u.count })}{u.crit ? ` · ${u.crit} ${t("admin.users.crit")}` : ""}</td>
              </tr>
            ))}
          </tbody></table>
        )}

        {tab === "tokens" && (
          <div className="adminw-tokens">
            <div className="adminw-kpis">
              <div className="adminw-kpi"><b>{fmtNum(usage.total)}</b><span>{t("admin.tokens.total")}</span></div>
              <div className="adminw-kpi"><b>{fmtNum(usage.calls)}</b><span>{t("admin.tokens.calls")}</span></div>
            </div>
            <h5>{t("admin.tokens.bymodel")}</h5>
            {Object.keys(usage.byModel).length === 0 ? <p className="muted small">—</p> : (
              <ul className="adminw-bymodel">
                {Object.entries(usage.byModel).sort((a, b) => b[1] - a[1]).map(([m, v]) => {
                  const pct = usage.total ? Math.round((v / usage.total) * 100) : 0;
                  return (
                    <li key={m}>
                      <div className="abm-h"><span>{m}</span><b>{fmtNum(v)}</b></div>
                      <div className="abm-bar"><div style={{ width: `${pct}%` }} /></div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="muted small">{t("admin.tokens.note")}</p>
          </div>
        )}

        {tab === "config" && <ConfigWindow />}
      </div>
    </div>
  );
}
