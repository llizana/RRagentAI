import { useT } from "../../i18n.jsx";

/** Campos de formulario reutilizables para los módulos de configuración (EPIC-09). */

export function NumberRow({ labelKey, value, onChange, step = 1, min }) {
  const t = useT();
  return (
    <div className="cfgform-row">
      <label>{t(labelKey)}</label>
      <input
        type="number"
        value={value ?? ""}
        step={step}
        min={min}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
      />
    </div>
  );
}

export function TextRow({ labelKey, value, onChange, placeholder }) {
  const t = useT();
  return (
    <div className="cfgform-row">
      <label>{t(labelKey)}</label>
      <input type="text" value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function CheckRow({ labelKey, value, onChange }) {
  const t = useT();
  return (
    <div className="cfgform-row">
      <label>{t(labelKey)}</label>
      <span className="cfgform-check">
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
      </span>
    </div>
  );
}

export function SelectRow({ labelKey, value, options, onChange }) {
  const t = useT();
  return (
    <div className="cfgform-row">
      <label>{t(labelKey)}</label>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{t(o.labelKey)}</option>
        ))}
      </select>
    </div>
  );
}
