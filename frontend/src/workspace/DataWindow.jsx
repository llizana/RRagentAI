import { useEffect, useState } from "react";
import { getCustomer, getAnalysis } from "../api.js";
import { ConsumoView, FacturacionView, SoporteView, TimelineView, ContratoView, AnalisisView, ProvisioningView } from "./views.jsx";

/** Panel de "Evidencia": fuentes de datos disponibles + evidencia del análisis. */
function EvidenciaView({ history, findings }) {
  const dh = history.domain_health ?? {};
  const sources = [
    { ok: (dh.consumption?.readings?.length ?? 0) > 0, label: "Sistema de Medición", detail: `${dh.consumption?.readings?.length ?? 0} lectura(s)` },
    { ok: (dh.billing?.invoices?.length ?? 0) > 0, label: "Facturación", detail: `${dh.billing?.invoices?.length ?? 0} factura(s) · ${dh.billing?.disputes?.length ?? 0} disputa(s)` },
    { ok: (dh.support?.tickets?.length ?? 0) > 0, label: "Tickets de Soporte", detail: `${dh.support?.tickets?.length ?? 0} ticket(s)` },
    { ok: (history.timeline?.length ?? 0) > 0, label: "Logs de Actividad", detail: `${history.timeline?.length ?? 0} evento(s)` },
  ];
  return (
    <div className="dv">
      <h5>Fuentes clave</h5>
      <ul className="ev-list">
        {sources.map((s, i) => (
          <li key={i}><span className={s.ok ? "ev-on" : "ev-off"}>{s.ok ? "✓" : "○"}</span> {s.label} <span className="muted small">{s.detail}</span></li>
        ))}
      </ul>
      {findings?.root_cause?.evidence?.length > 0 && (
        <>
          <h5>Evidencia del análisis</h5>
          <ul className="ck">{findings.root_cause.evidence.map((e, i) => <li key={i}>• {e}</li>)}</ul>
        </>
      )}
    </div>
  );
}

/** Ventana de datos independiente (pop-out de una dimensión del cliente). */
export default function DataWindow({ id, view }) {
  const [data, setData] = useState(null);
  const [findings, setFindings] = useState(null);
  useEffect(() => {
    getCustomer(id).then(setData).catch(() => {});
    if (view === "analisis" || view === "evidencia") getAnalysis(id).then((d) => setFindings(d.findings)).catch(() => setFindings(null));
  }, [id, view]);
  if (!data) return <p className="muted">Cargando…</p>;
  const dh = data.history.domain_health;
  switch (view) {
    case "consumo": return <ConsumoView consumption={dh.consumption} />;
    case "facturacion": return <FacturacionView billing={dh.billing} />;
    case "soporte": return <SoporteView support={dh.support} />;
    case "timeline": return <TimelineView timeline={data.history.timeline} asOf={data.history.as_of} />;
    case "contrato": return <ContratoView contract={data.contract} />;
    case "provisioning": return <ProvisioningView history={data.history} contract={data.contract} />;
    case "analisis": return <AnalisisView findings={findings} />;
    case "evidencia": return <EvidenciaView history={data.history} findings={findings} />;
    default: return null;
  }
}
