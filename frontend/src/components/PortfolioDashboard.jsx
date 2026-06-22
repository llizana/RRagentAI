import { useEffect, useState } from "react";
import { getCustomers, getWatchlist, runReview } from "../api.js";

const fmtMoney = (n) =>
  typeof n === "number" ? `$${(n / 1_000_000).toFixed(2)}M` : "—";

export default function PortfolioDashboard({ onSelectCustomer }) {
  const [customers, setCustomers] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);

  async function load() {
    try {
      const [c, w] = await Promise.all([getCustomers(), getWatchlist()]);
      setCustomers(c.customers);
      setWatchlist(w.watchlist);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRun() {
    setRunning(true);
    setError(null);
    try {
      const res = await runReview();
      setWatchlist(res.watchlist);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="screen">
      <div className="screen-head">
        <div>
          <h2>Portfolio Dashboard</h2>
          <p className="muted">Estado de salud y prioridad de la cartera</p>
        </div>
        <button className="primary" onClick={handleRun} disabled={running}>
          {running ? "Analizando…" : "Ejecutar revisión del portafolio"}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <section className="card">
        <h3>Clientes</h3>
        <table className="grid">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Segmento</th>
              <th>Valor anual</th>
              <th>Renovación</th>
              <th>Estado</th>
              <th>Prioridad</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="row" onClick={() => onSelectCustomer(c.id)}>
                <td>
                  <strong>{c.customer_name}</strong>
                  <div className="muted small">{c.account_tier} · {c.account_manager}</div>
                </td>
                <td>{c.segment}</td>
                <td>{fmtMoney(c.annual_value)}</td>
                <td>{c.days_to_renewal != null ? `${c.days_to_renewal} días` : "—"}</td>
                <td><span className={`badge status-${c.status.toLowerCase()}`}>{c.status}</span></td>
                <td><span className={`badge prio-${c.priority.toLowerCase()}`}>{c.priority}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h3>Watchlist priorizado</h3>
        {watchlist.length === 0 && <p className="muted">Sin clientes en riesgo.</p>}
        {watchlist.map((w) => (
          <div key={w.id} className="watch-item" onClick={() => onSelectCustomer(w.id)}>
            <div className="watch-head">
              <strong>{w.customer}</strong>
              <span className={`badge prio-${w.priority.toLowerCase()}`}>{w.priority}</span>
              <span className={`badge status-${w.status.toLowerCase()}`}>{w.status}</span>
            </div>
            <ul className="reasons">
              {w.reasons.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
            <div className="action">→ {w.recommendedAction}</div>
          </div>
        ))}
      </section>
    </div>
  );
}
