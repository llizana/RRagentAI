import { useEffect, useState, useCallback } from "react";
import { useT } from "../../i18n.jsx";
import { getProvider, setProvider, addProvider } from "../../api.js";

const EMPTY = { id: "", label: "", model: "", apiKey: "", baseURL: "" };

/**
 * Gestor de proveedores de IA reales (EPIC-09 · STORY-03). Reemplaza el selector
 * genérico: lista los proveedores configurados (lib/providers.js vía /api/provider)
 * con su modelo y disponibilidad, permite ver el detalle de cada uno, marcarlo
 * como activo y agregar uno nuevo (OpenAI-compatible). La API key nunca se expone.
 */
export default function ProviderManager() {
  const t = useT();
  const [active, setActive] = useState(null);
  const [providers, setProviders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [addError, setAddError] = useState(null);

  const load = useCallback(async () => {
    try {
      const d = await getProvider();
      setActive(d.active);
      setProviders(d.providers);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const makeActive = async (id) => {
    setBusy(true); setError(null);
    try {
      const d = await setProvider(id);
      setActive(d.active);
      setProviders(d.providers);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const submitAdd = async (e) => {
    e.preventDefault();
    setBusy(true); setAddError(null);
    try {
      await addProvider(form);
      setForm(EMPTY);
      setAdding(false);
      await load();
    } catch (err) { setAddError(err.message); }
    finally { setBusy(false); }
  };

  const setF = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const sel = providers.find((p) => p.id === selected);

  return (
    <fieldset>
      <legend>{t("aicfg.providers")}</legend>
      {error && <p className="cfg-msg-err">{error}</p>}

      <ul className="prov-list">
        {providers.map((p) => (
          <li
            key={p.id}
            className={`prov-item${p.id === selected ? " selected" : ""}`}
            role="button" tabIndex={0}
            onClick={() => setSelected(p.id === selected ? null : p.id)}
            onKeyDown={(e) => { if (e.key === "Enter") setSelected(p.id === selected ? null : p.id); }}
          >
            <span className="prov-name">{p.label}{p.id === active && <span className="prov-active-dot" aria-hidden="true"> ●</span>}</span>
            <span className="muted small prov-model">{p.model}</span>
            <span className={`prov-avail ${p.available ? "ok" : "off"}`}>
              {t(p.available ? "aicfg.prov.available" : "aicfg.prov.unavailable")}
            </span>
          </li>
        ))}
      </ul>

      {sel && (
        <div className="prov-detail">
          <dl className="health-details-dl">
            <div><dt>ID</dt><dd>{sel.id}</dd></div>
            <div><dt>{t("aicfg.prov.model")}</dt><dd>{sel.model}</dd></div>
            <div><dt>{t("aicfg.prov.kind")}</dt><dd>{t(sel.custom ? "aicfg.prov.custom" : "aicfg.prov.base")}</dd></div>
            <div><dt>{t("aicfg.prov.status")}</dt><dd>{t(sel.available ? "aicfg.prov.available" : "aicfg.prov.unavailable")}</dd></div>
          </dl>
          {sel.id === active
            ? <span className="cfg-msg-ok">{t("aicfg.prov.is_active")}</span>
            : sel.available && <button type="button" className="btn-primary" disabled={busy} onClick={() => makeActive(sel.id)}>{t("aicfg.prov.use")}</button>}
        </div>
      )}

      {adding ? (
        <form className="prov-add-form" onSubmit={submitAdd}>
          <div className="cfgform-row"><label>{t("aicfg.prov.f.id")}</label><input type="text" value={form.id} onChange={(e) => setF("id", e.target.value)} required /></div>
          <div className="cfgform-row"><label>{t("aicfg.prov.f.label")}</label><input type="text" value={form.label} onChange={(e) => setF("label", e.target.value)} /></div>
          <div className="cfgform-row"><label>{t("aicfg.prov.f.model")}</label><input type="text" value={form.model} onChange={(e) => setF("model", e.target.value)} required /></div>
          <div className="cfgform-row"><label>{t("aicfg.prov.f.apiKey")}</label><input type="password" value={form.apiKey} onChange={(e) => setF("apiKey", e.target.value)} required /></div>
          <div className="cfgform-row"><label>{t("aicfg.prov.f.baseURL")}</label><input type="text" value={form.baseURL} onChange={(e) => setF("baseURL", e.target.value)} /></div>
          {addError && <p className="cfg-msg-err">{addError}</p>}
          <div className="cfg-toolbar">
            <button type="submit" className="btn-primary" disabled={busy}>{t("aicfg.prov.save_btn")}</button>
            <button type="button" className="wq-filter" onClick={() => { setAdding(false); setAddError(null); setForm(EMPTY); }}>{t("aicfg.prov.cancel")}</button>
          </div>
        </form>
      ) : (
        <button type="button" className="wq-filter prov-add-btn" onClick={() => setAdding(true)}>+ {t("aicfg.prov.add")}</button>
      )}
    </fieldset>
  );
}
