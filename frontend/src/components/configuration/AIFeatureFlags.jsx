import { useT } from "../../i18n.jsx";
import { CheckRow } from "./fields.jsx";

const FLAGS = ["findings", "recommendations", "executiveSummary", "policyEvaluation", "rootCauseAnalysis"];

/** Feature flags de IA (EPIC-09 · STORY-03). `onChange(field, value)`. */
export default function AIFeatureFlags({ value, onChange }) {
  const t = useT();
  const f = value ?? {};
  return (
    <fieldset>
      <legend>{t("aicfg.features")}</legend>
      {FLAGS.map((flag) => (
        <CheckRow key={flag} labelKey={`aicfg.features.${flag}`} value={f[flag]} onChange={(v) => onChange(flag, v)} />
      ))}
    </fieldset>
  );
}
