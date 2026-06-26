import { useT } from "../../i18n.jsx";
import { NumberRow, CheckRow } from "./fields.jsx";

/** Configuración del scheduler (EPIC-09 · STORY-02). `onChange(field, value)`. */
export default function SchedulerSettings({ value, onChange }) {
  const t = useT();
  const s = value ?? {};
  return (
    <fieldset>
      <legend>{t("mcfg.scheduler")}</legend>
      <CheckRow labelKey="mcfg.scheduler.enabled" value={s.enabled} onChange={(v) => onChange("enabled", v)} />
      <NumberRow labelKey="mcfg.scheduler.interval" value={s.intervalMinutes} onChange={(v) => onChange("intervalMinutes", v)} min={1} />
      <NumberRow labelKey="mcfg.scheduler.maxConcurrent" value={s.maxConcurrent} onChange={(v) => onChange("maxConcurrent", v)} min={1} />
      <NumberRow labelKey="mcfg.scheduler.retries" value={s.retryAttempts} onChange={(v) => onChange("retryAttempts", v)} min={0} />
      <NumberRow labelKey="mcfg.scheduler.timeout" value={s.executionTimeoutSeconds} onChange={(v) => onChange("executionTimeoutSeconds", v)} min={1} />
    </fieldset>
  );
}
