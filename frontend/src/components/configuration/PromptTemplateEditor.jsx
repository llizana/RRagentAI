import { useT } from "../../i18n.jsx";

const PROMPTS = [
  ["findings", "aicfg.prompts.findings"],
  ["recommendations", "aicfg.prompts.recommendations"],
  ["executive-summary", "aicfg.prompts.executive-summary"],
];

/**
 * Editor de plantillas de prompt (EPIC-09 · STORY-03). Edita las plantillas que
 * el AI Agent usa; la ejecución del prompt sigue siendo responsabilidad del
 * Agent. Recibe el setter de ruta completa `setField`.
 */
export default function PromptTemplateEditor({ value, setField }) {
  const t = useT();
  const p = value ?? {};
  return (
    <fieldset>
      <legend>{t("aicfg.prompts")}</legend>
      {PROMPTS.map(([id, labelKey]) => (
        <div className="cfgform-prompt" key={id}>
          <label>{t(labelKey)}</label>
          <textarea value={p[id] ?? ""} onChange={(e) => setField(`prompts.${id}`, e.target.value)} />
        </div>
      ))}
    </fieldset>
  );
}
