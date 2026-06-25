import { useEffect, useState } from "react";
import Header from "./Header.jsx";
import Sidebar from "./Sidebar.jsx";
import Dashboard from "../../pages/BubuOperations/Dashboard.jsx";
import Monitoring from "../../pages/BubuOperations/Monitoring.jsx";
import Activity from "../../pages/BubuOperations/Activity.jsx";
import PlatformHealth from "../../pages/BubuOperations/PlatformHealth.jsx";
import Configuration from "../../pages/BubuOperations/Configuration.jsx";

/**
 * Shell del BUBU Operations Center: Header + Sidebar persistente + contenido.
 *
 * Navegación dirigida por estado local (sin react-router, como el resto de la
 * app): seleccionar en el Sidebar solo cambia `page` y, por tanto, el contenido
 * principal. El tema se gestiona aquí con el mismo patrón que Workspace/AdminApp
 * (data-theme en <html> + localStorage "bubu_theme") para no duplicar lógica.
 */
const PAGES = {
  dashboard: Dashboard,
  monitoring: Monitoring,
  activity: Activity,
  platform: PlatformHealth,
  configuration: Configuration,
};

export default function AdminLayout({ onBack }) {
  const [page, setPage] = useState("dashboard");
  const [theme, setTheme] = useState(() => localStorage.getItem("bubu_theme") || "dark");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("bubu_theme", theme);
  }, [theme]);

  const Page = PAGES[page] ?? Dashboard;

  return (
    <div className="opsc">
      <Header theme={theme} onToggleTheme={() => setTheme((th) => (th === "dark" ? "light" : "dark"))} onBack={onBack} />
      <div className="opsc-body">
        <Sidebar active={page} onSelect={setPage} />
        <main className="opsc-content">
          <Page />
        </main>
      </div>
    </div>
  );
}
