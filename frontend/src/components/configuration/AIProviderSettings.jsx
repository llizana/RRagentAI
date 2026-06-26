import { useT } from "../../i18n.jsx";
import { TextRow, SelectRow } from "./fields.jsx";

const PROVIDERS = [
  { value: "openai", labelKey: "aicfg.prov.openai" },
  { value: "azure-openai", labelKey: "aicfg.prov.azure-openai" },
  { value: "anthropic", labelKey: "aicfg.prov.anthropic" },
  { value: "google-gemini", labelKey: "aicfg.prov.google-gemini" },
  { value: "local", labelKey: "aicfg.prov.local" },
];

/** Configuración del proveedor de IA (EPIC-09 · STORY-03). `onChange(field, value)`. */
export default function AIProviderSettings({ value, onChange }) {
  const t = useT();
  const p = value ?? {};
  return (
    <fieldset>
      <legend>{t("aicfg.provider")}</legend>
      <SelectRow labelKey="aicfg.provider.provider" value={p.provider} options={PROVIDERS} onChange={(v) => onChange("provider", v)} />
      <TextRow labelKey="aicfg.provider.endpoint" value={p.endpoint} onChange={(v) => onChange("endpoint", v)} />
      <TextRow labelKey="aicfg.provider.apiVersion" value={p.apiVersion} onChange={(v) => onChange("apiVersion", v)} />
      <TextRow labelKey="aicfg.provider.organization" value={p.organization} onChange={(v) => onChange("organization", v)} />
    </fieldset>
  );
}
