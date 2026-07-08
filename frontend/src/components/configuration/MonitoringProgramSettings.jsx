import { useT } from "../../i18n.jsx";
import { NumberRow, SelectRow } from "./fields.jsx";

const PRIORITY_OPTIONS = [
  { value: "low", labelKey: "mcfg.priority.low" },
  { value: "medium", labelKey: "mcfg.priority.medium" },
  { value: "high", labelKey: "mcfg.priority.high" },
];

/** Defaults de programas de monitoreo (EPIC-09 · STORY-02). `onChange(field, value)`. */
export default function MonitoringProgramSettings({ value, onChange }) {
  const t = useT();
  const p = value ?? {};
  return (
    <fieldset>
      <legend>{t("mcfg.programs")}</legend>
      <NumberRow labelKey="mcfg.programs.frequency" value={p.defaultFrequencyMinutes} onChange={(v) => onChange("defaultFrequencyMinutes", v)} min={1} />
      <NumberRow labelKey="mcfg.programs.maxCustomers" value={p.maxCustomersPerExecution} onChange={(v) => onChange("maxCustomersPerExecution", v)} min={1} />
      <SelectRow labelKey="mcfg.programs.priority" value={p.defaultPriority} options={PRIORITY_OPTIONS} onChange={(v) => onChange("defaultPriority", v)} />
    </fieldset>
  );
}
