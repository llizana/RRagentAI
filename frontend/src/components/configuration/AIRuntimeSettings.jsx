import { useT } from "../../i18n.jsx";
import { NumberRow } from "./fields.jsx";

/** Parámetros de runtime de IA (EPIC-09 · STORY-03). `onChange(field, value)`. */
export default function AIRuntimeSettings({ value, onChange }) {
  const t = useT();
  const r = value ?? {};
  return (
    <fieldset>
      <legend>{t("aicfg.runtime")}</legend>
      <NumberRow labelKey="aicfg.runtime.temperature" value={r.temperature} onChange={(v) => onChange("temperature", v)} step={0.1} min={0} />
      <NumberRow labelKey="aicfg.runtime.maxTokens" value={r.maxTokens} onChange={(v) => onChange("maxTokens", v)} min={1} />
      <NumberRow labelKey="aicfg.runtime.topP" value={r.topP} onChange={(v) => onChange("topP", v)} step={0.05} min={0} />
      <NumberRow labelKey="aicfg.runtime.presencePenalty" value={r.presencePenalty} onChange={(v) => onChange("presencePenalty", v)} step={0.1} />
      <NumberRow labelKey="aicfg.runtime.frequencyPenalty" value={r.frequencyPenalty} onChange={(v) => onChange("frequencyPenalty", v)} step={0.1} />
      <NumberRow labelKey="aicfg.runtime.timeout" value={r.timeoutSeconds} onChange={(v) => onChange("timeoutSeconds", v)} min={1} />
      <NumberRow labelKey="aicfg.runtime.retries" value={r.retryAttempts} onChange={(v) => onChange("retryAttempts", v)} min={0} />
    </fieldset>
  );
}
