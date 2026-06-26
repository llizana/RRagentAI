import { useNavigate } from "react-router-dom";
import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import AIProviderSettings from "../../components/configuration/AIProviderSettings.jsx";
import AIModelSettings from "../../components/configuration/AIModelSettings.jsx";
import AIRuntimeSettings from "../../components/configuration/AIRuntimeSettings.jsx";
import AIFeatureFlags from "../../components/configuration/AIFeatureFlags.jsx";
import PromptTemplateEditor from "../../components/configuration/PromptTemplateEditor.jsx";
import ConfigurationToolbar from "../../components/configuration/ConfigurationToolbar.jsx";
import { useConfigForm } from "../../components/configuration/useConfigForm.js";
import { getAIConfiguration, saveAIConfiguration, resetConfiguration } from "../../services/configurationApi.js";

/**
 * AI Configuration (EPIC-09 · STORY-03). Configura provider, modelo, parámetros
 * de runtime, feature flags y plantillas de prompt. Valida en backend antes de
 * persistir; los cambios aplican a peticiones de IA futuras. No ejecuta inferencia.
 */
export default function AIConfiguration() {
  const t = useT();
  const navigate = useNavigate();
  const { config, setField, loading, loadError, saving, message, errors, onSave, onReset } = useConfigForm({
    load: getAIConfiguration,
    save: (cfg) => saveAIConfiguration(cfg, "admin"),
    reset: () => resetConfiguration("ai"),
  });

  return (
    <section className="opsc-page act-page">
      <button className="cfg-back" onClick={() => navigate("/admin/configuration")}>← {t("cfg.back")}</button>
      <SectionHeader title={t("aicfg.title")} description={t("aicfg.subtitle")} />

      {loading && <p className="muted">{t("cfg.loading")}</p>}
      {!loading && loadError && <p className="mp-error">{t("cfg.load_error")}</p>}

      {!loading && !loadError && config && (
        <div className="cfgform">
          <AIProviderSettings value={config.provider} onChange={(f, v) => setField(`provider.${f}`, v)} />
          <AIModelSettings value={config.model} onChange={(f, v) => setField(`model.${f}`, v)} />
          <AIRuntimeSettings value={config.runtime} onChange={(f, v) => setField(`runtime.${f}`, v)} />
          <AIFeatureFlags value={config.features} onChange={(f, v) => setField(`features.${f}`, v)} />
          <PromptTemplateEditor value={config.prompts} setField={setField} />
          <ConfigurationToolbar onSave={onSave} onReset={onReset} saving={saving} message={message} errors={errors} />
        </div>
      )}
    </section>
  );
}
