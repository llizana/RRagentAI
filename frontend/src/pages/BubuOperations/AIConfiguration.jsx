import { useNavigate } from "react-router-dom";
import { useT } from "../../i18n.jsx";
import SectionHeader from "../../components/AdminLayout/SectionHeader.jsx";
import ProviderManager from "../../components/configuration/ProviderManager.jsx";

export default function AIConfiguration() {
  const t = useT();
  const navigate = useNavigate();

  return (
    <section className="opsc-page act-page">
      <button className="cfg-back" onClick={() => navigate("/admin/configuration")}>← {t("cfg.back")}</button>
      <SectionHeader title={t("aicfg.title")} description={t("aicfg.subtitle")} />
      <ProviderManager />
    </section>
  );
}
