import { useEffect, useState } from "react";
import { getProvider, addProvider } from "../api.js";

export default function ConfigWindow() {
  const [tab, setTab] = useState("reglas");
  const [rules, setRules] = useState(() => localStorage.getItem("bubu_rules") || "");
  const [saved, setSaved] = useState(false);

  const [providers, setProviders] = useState([]);
  const [form, setForm] = useState({ id: "", label: "", baseURL: "", model: "", apiKey: "" });
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);

  function loadProviders() {
    getProvider().then((d) => setProviders(d.providers)).catch(() => {});
  }
  useEffect(loadProviders, []);

  function saveRules() {
    localStorage.setItem("bubu_rules", rules);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  async function submitProvider(e) {
    e.preventDefault();
    setError(null);
    setAdding(true);
    try {
      await addProvider(form);
      setForm({ id: "", label: "", baseURL: "", model: "", apiKey: "" });
      loadProviders();
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="cfg">
      <div className="cfg-tabs">
        <button className={tab === "reglas" ? "active" : ""} onClick={() => setTab("reglas")}>Reglas</button>
        <button className={tab === "modelos" ? "active" : ""} onClick={() => setTab("modelos")}>Modelos</button>
      </div>

      {tab === "reglas" && (
        <div className="cfg-section">
          <p className="muted small">Instrucciones adicionales para BUBU. Se aplican a todas sus respuestas (tono, idioma, límites, prioridades…).</p>
          <textarea
            className="cfg-rules"
            value={rules}
            onChange={(e) => setRules(e.target.value)}
            placeholder={"Ej.:\n- Responde siempre en español, breve y ejecutivo.\n- Prioriza clientes Tier-1.\n- No ofrezcas descuentos sin aprobación."}
          />
          <div className="cfg-actions">
            <button className="primary sm" onClick={saveRules}>Guardar reglas</button>
            {saved && <span className="cfg-ok">✓ Guardado</span>}
          </div>
        </div>
      )}

      {tab === "modelos" && (
        <div className="cfg-section">
          <h5>Modelos configurados</h5>
          <ul className="cfg-models">
            {providers.map((p) => (
              <li key={p.id}>
                <span className={`dot ${p.available ? "on" : "off"}`} />
                <strong>{p.label}</strong> <span className="muted small">{p.model}</span>
                {p.custom && <span className="tag">custom</span>}
                {!p.available && <span className="muted small"> · sin key</span>}
              </li>
            ))}
          </ul>

          <h5>Añadir modelo (OpenAI-compatible)</h5>
          <form className="cfg-form" onSubmit={submitProvider}>
            <input placeholder="id (ej. mistral)" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} />
            <input placeholder="Nombre visible (ej. Mistral Large)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
            <input placeholder="Base URL (ej. https://api.mistral.ai/v1)" value={form.baseURL} onChange={(e) => setForm({ ...form, baseURL: e.target.value })} />
            <input placeholder="Modelo (ej. mistral-large-latest)" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            <input placeholder="API key" type="password" value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} />
            {error && <div className="error sm">{error}</div>}
            <button className="primary sm" type="submit" disabled={adding}>{adding ? "Añadiendo…" : "Añadir modelo"}</button>
          </form>
          <p className="muted small">Nota: los modelos añadidos viven en memoria del backend; se pierden al reiniciarlo.</p>
        </div>
      )}
    </div>
  );
}
