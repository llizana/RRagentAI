import { useEffect, useState } from "react";
import { getCustomers } from "../api.js";

const fmtMoney = (n) => (typeof n === "number" ? `$${(n / 1_000_000).toFixed(2)}M` : "—");
const PRIO = { High: ["Alta", "alta"], Medium: ["Media", "media"], Low: ["Baja", "baja"] };

function riskScore(c) {
  const base = c.status === "Critical" ? 82 : c.status === "Warning" ? 55 : 28;
  const sig = (c.signals ?? []).filter((s) => s.severity !== "low").length;
  return Math.min(99, base + sig * 3);
}
const riskClass = (r) => (r >= 75 ? "crit" : r >= 50 ? "warn" : "ok");

export default function ClientesWindow({ onOpenDetalle }) {
  const [customers, setCustomers] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    getCustomers().then((d) => setCustomers(d.customers)).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="error">{error}</div>;

  return (
    <div className="cliw">
      <div className="cliw-head">
        <span className="muted small">Actualizado hoy · {customers.length} cliente(s)</span>
      </div>
      <table className="cliw-table">
        <thead>
          <tr><th>Cliente</th><th>Riesgo</th><th>Renovación</th><th>Prioridad</th><th>Valor anual</th></tr>
        </thead>
        <tbody>
          {customers.map((c) => {
            const r = riskScore(c);
            const [plabel, pclass] = PRIO[c.priority] ?? ["—", "low"];
            return (
              <tr key={c.id} className="cliw-row" onClick={() => onOpenDetalle(c.id, c.customer_name)}>
                <td>
                  <strong>{c.customer_name}</strong>
                  <div className="muted small">{c.account_tier} · {c.account_manager}</div>
                </td>
                <td><span className={`risk-badge ${riskClass(r)}`}>{r}</span></td>
                <td>{c.days_to_renewal != null ? `${c.days_to_renewal} días` : "—"}</td>
                <td><span className={`prio-badge ${pclass}`}>{plabel}</span></td>
                <td>{fmtMoney(c.annual_value)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
