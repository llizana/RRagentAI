import { useNavigate } from "react-router-dom";
import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import SchedulerSettings from "../../components/configuration/SchedulerSettings.jsx";
import MonitoringProgramSettings from "../../components/configuration/MonitoringProgramSettings.jsx";
import EvaluationPolicySettings from "../../components/configuration/EvaluationPolicySettings.jsx";
import ConfigurationToolbar from "../../components/configuration/ConfigurationToolbar.jsx";
import { useConfigForm } from "../../components/configuration/useConfigForm.js";
import { getMonitoringConfiguration, saveMonitoringConfiguration, resetConfiguration } from "../../services/configurationApi.js";

/**
 * Monitoring Configuration (EPIC-09 · STORY-02). Configura scheduler, defaults de
 * programas y políticas de evaluación. Valida en backend antes de persistir; los
 * cambios aplican a ejecuciones futuras. No ejecuta programas.
 */
export default function MonitoringConfiguration() {
  const t = useT();
  const navigate = useNavigate();
  const { config, setField, loading, loadError, saving, message, errors, onSave, onReset } = useConfigForm({
    load: getMonitoringConfiguration,
    save: (cfg) => saveMonitoringConfiguration(cfg, "admin"),
    reset: () => resetConfiguration("monitoring"),
  });

  return (
    <section className="opsc-page act-page">
      <button className="cfg-back" onClick={() => navigate("/admin/configuration")}>← {t("cfg.back")}</button>
      <SectionHeader title={t("mcfg.title")} description={t("mcfg.subtitle")} />

      {loading && <p className="muted">{t("cfg.loading")}</p>}
      {!loading && loadError && <p className="mp-error">{t("cfg.load_error")}</p>}

      {!loading && !loadError && config && (
        <div className="cfgform">
          <SchedulerSettings value={config.scheduler} onChange={(f, v) => setField(`scheduler.${f}`, v)} />
          <MonitoringProgramSettings value={config.programs} onChange={(f, v) => setField(`programs.${f}`, v)} />
          <EvaluationPolicySettings value={config.evaluationPolicies} setField={setField} />
          <ConfigurationToolbar onSave={onSave} onReset={onReset} saving={saving} message={message} errors={errors} />
        </div>
      )}
    </section>
  );
}
