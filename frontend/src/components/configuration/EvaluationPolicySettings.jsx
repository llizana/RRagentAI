import { useT } from "../../i18n.jsx";
import { NumberRow, CheckRow } from "./fields.jsx";

/**
 * Políticas de evaluación (EPIC-09 · STORY-02). Recibe el setter de ruta completa
 * `setField(path, value)` por los umbrales anidados en healthThresholds.
 */
export default function EvaluationPolicySettings({ value, setField }) {
  const t = useT();
  const ep = value ?? {};
  const th = ep.healthThresholds ?? {};
  return (
    <fieldset>
      <legend>{t("mcfg.policies")}</legend>
      <NumberRow labelKey="mcfg.policies.critical" value={th.critical} onChange={(v) => setField("evaluationPolicies.healthThresholds.critical", v)} min={0} />
      <NumberRow labelKey="mcfg.policies.warning" value={th.warning} onChange={(v) => setField("evaluationPolicies.healthThresholds.warning", v)} min={0} />
      <NumberRow labelKey="mcfg.policies.trendWindow" value={ep.trendWindowDays} onChange={(v) => setField("evaluationPolicies.trendWindowDays", v)} min={1} />
      <CheckRow labelKey="mcfg.policies.recommendations" value={ep.recommendationsEnabled} onChange={(v) => setField("evaluationPolicies.recommendationsEnabled", v)} />
    </fieldset>
  );
}
