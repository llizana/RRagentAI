import { useEffect, useState } from "react";
import { getCustomers } from "../api.js";
import { useT } from "../i18n.jsx";

const fmtMoney = (n) => (typeof n === "number" ? `$${(n / 1_000_000).toFixed(2)}M` : "—");

const STATUS_ORDER = { Critical: 3, Warning: 2, Stable: 1 };
const PRIO_ORDER   = { High: 3, Medium: 2, Low: 1 };

function sortKey(c) {
  return (STATUS_ORDER[c.status] ?? 0) * 10 + (PRIO_ORDER[c.priority] ?? 0);
}

export default function ClientesWindow({ onOpenDetalle, reloadSignal, onClaim }) {
  const t = useT();
  const [customers, setCustomers] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    getCustomers().then((d) => setCustomers(d.customers)).catch((e) => setError(e.message));
  }, [reloadSignal]);

  if (error) return <div className="error">{error}</div>;

  const available = customers
    .filter((c) => !c.assigned_to)
    .sort((a, b) => sortKey(b) - sortKey(a))
    .slice(0, 10);

  return (
    <div className="cliw">
      <div className="cliw-head">
        <span className="muted small">{t("clientes.head", { n: available.length })}</span>
      </div>
      {available.length === 0
        ? <p className="muted" style={{ padding: "1rem" }}>{t("clientes.none_available")}</p>
        : (
          <table className="cliw-table">
            <thead>
              <tr>
                <th>{t("wq.col.customer")}</th>
                <th>{t("wq.col.health")}</th>
                <th>{t("wq.col.priority")}</th>
                <th>{t("clientes.col.renewal")}</th>
                <th>{t("clientes.col.value")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {available.map((c) => {
                const pkey = String(c.priority ?? "low").toLowerCase();
                const skey = String(c.status ?? "stable").toLowerCase();
                return (
                  <tr key={c.id} className="cliw-row" onClick={() => onOpenDetalle(c.id, c.customer_name)}>
                    <td>
                      <strong>{c.customer_name}</strong>
                      <div className="muted small" style={{display:"flex", alignItems:"center", gap:"0.35rem", flexWrap:"wrap"}}>
                        <span>{t("common.account_id")}:</span>
                        <span className="detw-account-chip">{c.id}</span>
                        <span>· {c.account_tier} · {c.account_manager}</span>
                      </div>
                    </td>
                    <td><span className={`wq-health wq-health-${skey}`}>{t(`wq.health.${skey}`)}</span></td>
                    <td><span className={`wq-prio wq-prio-${pkey}`}>{t(`wq.priority.${pkey}`)}</span></td>
                    <td>{c.days_to_renewal != null ? t("common.days", { n: c.days_to_renewal }) : "—"}</td>
                    <td>{fmtMoney(c.annual_value)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <button className="pf-act" onClick={() => onClaim(c.id)}>{t("clientes.take")}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
    </div>
  );
}
