import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header.jsx";
import Sidebar from "./Sidebar.jsx";

/**
 * Shell del BUBU Operations Center: Header + Sidebar persistente + contenido.
 *
 * La navegación la gestiona react-router (rutas anidadas bajo /admin): la página
 * activa se renderiza en <Outlet/> y el Sidebar enlaza con NavLink, por lo que
 * el shell no guarda estado de página. El tema se gestiona aquí con el mismo
 * patrón que Workspace/AdminApp (data-theme en <html> + localStorage "bubu_theme").
 */
export default function AdminLayout({ onBack }) {
  const [theme, setTheme] = useState(() => localStorage.getItem("bubu_theme") || "dark");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("bubu_theme", theme);
  }, [theme]);

  return (
    <div className="opsc">
      <Header theme={theme} onToggleTheme={() => setTheme((th) => (th === "dark" ? "light" : "dark"))} onBack={onBack} />
      <div className="opsc-body">
        <Sidebar />
        <main className="opsc-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
