import { useEffect, useState } from "react";
import { getProvider, setProvider } from "../api.js";

export default function ProviderSwitch() {
  const [active, setActive] = useState(null);
  const [providers, setProviders] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getProvider()
      .then((d) => { setActive(d.active); setProviders(d.providers); })
      .catch((e) => setError(e.message));
  }, []);

  async function change(id) {
    setBusy(true);
    setError(null);
    try {
      const d = await setProvider(id);
      setActive(d.active);
      setProviders(d.providers);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const current = providers.find((p) => p.id === active);

  return (
    <div className="provider-switch" title={error ?? (current ? `Modelo: ${current.model}` : "")}>
      <span className="muted small">Modelo IA</span>
      <select
        value={active ?? ""}
        onChange={(e) => change(e.target.value)}
        disabled={busy || providers.length === 0}
      >
        {providers.map((p) => (
          <option key={p.id} value={p.id} disabled={!p.available}>
            {p.label}{p.available ? "" : " (sin key)"}
          </option>
        ))}
      </select>
      {current && <span className="provider-model">{current.model}</span>}
    </div>
  );
}
