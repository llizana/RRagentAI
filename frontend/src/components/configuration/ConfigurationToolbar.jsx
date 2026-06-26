import { useT } from "../../i18n.jsx";

/**
 * Barra de acciones de configuración (EPIC-09): Guardar + Restaurar defaults,
 * con mensajes de éxito y lista de errores de validación. Reutilizable por todos
 * los módulos de configuración.
 */
export default function ConfigurationToolbar({ onSave, onReset, saving, message, errors }) {
  const t = useT();
  return (
    <div className="cfg-toolbar">
      <button className="btn-primary" onClick={onSave} disabled={saving}>
        {saving ? t("cfg.saving") : t("cfg.save")}
      </button>
      <button className="wq-filter" onClick={onReset} disabled={saving}>{t("cfg.restore")}</button>
      {message === "ok" && <span className="cfg-msg-ok">{t("cfg.saved")}</span>}
      {message === "error" && (errors?.length
        ? <ul className="cfg-errors">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
        : <span className="cfg-msg-err">{t("cfg.save_error")}</span>)}
    </div>
  );
}
