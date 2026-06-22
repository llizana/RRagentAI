import { useEffect, useState } from "react";
import { getCustomer } from "../api.js";
import { ConsumoView, FacturacionView, SoporteView, TimelineView } from "./views.jsx";

/** Ventana de datos independiente (pop-out de una dimensión del cliente). */
export default function DataWindow({ id, view }) {
  const [data, setData] = useState(null);
  useEffect(() => { getCustomer(id).then(setData).catch(() => {}); }, [id]);
  if (!data) return <p className="muted">Cargando…</p>;
  const dh = data.history.domain_health;
  switch (view) {
    case "consumo": return <ConsumoView consumption={dh.consumption} />;
    case "facturacion": return <FacturacionView billing={dh.billing} />;
    case "soporte": return <SoporteView support={dh.support} />;
    case "timeline": return <TimelineView timeline={data.history.timeline} asOf={data.history.as_of} />;
    default: return null;
  }
}
