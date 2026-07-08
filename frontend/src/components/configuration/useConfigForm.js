import { useEffect, useState, useCallback, useRef } from "react";

/**
 * Hook compartido por los módulos de configuración (EPIC-09): carga el dominio,
 * mantiene la configuración editable, y expone save/reset con manejo de mensajes
 * y errores de validación (400). `api` = { load, save, reset } (devuelven el
 * dominio { configuration, ... }).
 */
export function useConfigForm(api) {
  const apiRef = useRef(api);
  apiRef.current = api;

  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // "ok" | "error" | null
  const [errors, setErrors] = useState([]);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const dom = await apiRef.current.load();
      setConfig(dom.configuration);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { reload(); }, [reload]);

  const setField = (path, value) =>
    setConfig((c) => {
      const next = structuredClone(c);
      const keys = path.split(".");
      let o = next;
      for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
      o[keys[keys.length - 1]] = value;
      return next;
    });

  const onSave = async () => {
    setSaving(true); setMessage(null); setErrors([]);
    try {
      const dom = await apiRef.current.save(config);
      setConfig(dom.configuration);
      setMessage("ok");
    } catch (err) {
      setErrors(err.errors ?? []);
      setMessage("error");
    } finally {
      setSaving(false);
    }
  };

  const onReset = async () => {
    setSaving(true); setMessage(null); setErrors([]);
    try {
      const dom = await apiRef.current.reset();
      setConfig(dom.configuration);
      setMessage("ok");
    } catch {
      setMessage("error");
    } finally {
      setSaving(false);
    }
  };

  return { config, setField, loading, loadError, saving, message, errors, onSave, onReset };
}
