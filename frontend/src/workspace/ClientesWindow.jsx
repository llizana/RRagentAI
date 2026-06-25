import { useEffect, useState } from "react";
import { getCustomers } from "../api.js";
import { useT } from "../i18n.jsx";

const fmtMoney = (n) => (typeof n === "number" ? `$${(n / 1_000_000).toFixed(2)}M` : "—");
const PRIO = { High: ["Alta", "alta"], Medium: ["Media", "media"], Low: ["Baja", "baja"] };

function riskScore(c) {
  const base = c.status === "Critical" ? 82 : c.status === "Warning" ? 55 : 28;
  const sig = (c.signals ?? []).filter((s) => s.severity !== "low").length;
  return Math.min(99, base + sig * 3);
}
const riskClass = (r) => (r >= 75 ? "crit" : r >= 50 ? "warn" : "ok");

export default function ClientesWindow({ onOpenDetalle, reloadSignal, currentUser, onClaim, onRelease }) {
  const t = useT();
  const [customers, setCustomers] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    getCustomers().then((d) => setCustomers(d.customers)).catch((e) => setError(e.message));
  }, [reloadSignal]);

  if (error) return <div className="error">{error}</div>;

  return (
    <div className="cliw">
      <div className="cliw-head">
        <span className="muted small">{t("clientes.head", { n: customers.length })}</span>
      </div>
      <table className="cliw-table">
        <thead>
          <tr><th>{t("clientes.col.client")}</th><th>{t("clientes.col.risk")}</th><th>{t("clientes.col.renewal")}</th><th>{t("clientes.col.priority")}</th><th>{t("clientes.col.value")}</th><th>{t("clientes.col.portfolio")}</th></tr>
        </thead>
        <tbody>
          {customers.map((c) => {
            const r = riskScore(c);
            const [plabel, pclass] = PRIO[c.priority] ?? ["—", "low"];
            const mine = c.assigned_to === currentUser;
            return (
              <tr key={c.id} className="cliw-row" onClick={() => onOpenDetalle(c.id, c.customer_name)}>
                <td>
                  <strong>{c.customer_name}</strong>
                  <div className="muted small">{c.account_tier} · {c.account_manager}</div>
                </td>
                <td><span className={`risk-badge ${riskClass(r)}`}>{r}</span></td>
                <td>{c.days_to_renewal != null ? t("common.days", { n: c.days_to_renewal }) : "—"}</td>
                <td><span className={`prio-badge ${pclass}`}>{plabel}</span></td>
                <td>{fmtMoney(c.annual_value)}</td>
                <td onClick={(e) => e.stopPropagation()}>
                  {mine ? (
                    <button className="pf-act mine" onClick={() => onRelease(c.id, c.customer_name)}>{t("clientes.release")}</button>
                  ) : c.assigned_to ? (
                    <span className="pf-taken" title={t("clientes.taken_by", { who: c.assigned_to })}>{t("clientes.taken_by", { who: c.assigned_to })}</span>
                  ) : (
                    <button className="pf-act" onClick={() => onClaim(c.id)}>{t("clientes.take")}</button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
