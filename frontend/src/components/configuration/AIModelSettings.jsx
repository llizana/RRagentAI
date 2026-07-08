import { useT } from "../../i18n.jsx";
import { TextRow } from "./fields.jsx";

/** Configuración de modelo de IA (EPIC-09 · STORY-03). `onChange(field, value)`. */
export default function AIModelSettings({ value, onChange }) {
  const t = useT();
  const m = value ?? {};
  return (
    <fieldset>
      <legend>{t("aicfg.model")}</legend>
      <TextRow labelKey="aicfg.model.default" value={m.defaultModel} onChange={(v) => onChange("defaultModel", v)} />
      <TextRow labelKey="aicfg.model.fallback" value={m.fallbackModel} onChange={(v) => onChange("fallbackModel", v)} />
    </fieldset>
  );
}
