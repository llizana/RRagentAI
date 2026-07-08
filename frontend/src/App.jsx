import { useState } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import LoginPage from "./components/LoginPage.jsx";
import AdminLayout from "./components/AdminLayout/AdminLayout.jsx";
import Dashboard from "./pages/BubuOperations/Dashboard.jsx";
import Monitoring from "./pages/BubuOperations/Monitoring.jsx";
import SchedulerConsole from "./pages/BubuOperations/SchedulerConsole.jsx";
import OperationalWorkQueue from "./pages/BubuOperations/OperationalWorkQueue.jsx";
import PlatformActivity from "./pages/BubuOperations/PlatformActivity.jsx";
import PlatformHealth from "./pages/BubuOperations/PlatformHealth.jsx";
import PlatformConfiguration from "./pages/BubuOperations/PlatformConfiguration.jsx";
import MonitoringConfiguration from "./pages/BubuOperations/MonitoringConfiguration.jsx";
import AIConfiguration from "./pages/BubuOperations/AIConfiguration.jsx";
import Workspace from "./workspace/Workspace.jsx";

export default function App() {
  const [user, setUser] = useState(() => localStorage.getItem("sf_user"));
  const [isAdmin, setIsAdmin] = useState(() => localStorage.getItem("sf_is_admin") === "1");
  const [avatarVariant, setAvatarVariant] = useState(() => Number(localStorage.getItem("bubu_variant")) || 2);
  const navigate = useNavigate();
  const location = useLocation();

  // Workspace siempre montado — el estado (chat, ventanas) sobrevive al navegar al admin.
  const isAdminRoute = location.pathname.startsWith("/admin");

  function toggleAvatar() {
    const v = Number(avatarVariant) === 1 ? 2 : 1;
    localStorage.setItem("bubu_variant", String(v));
    setAvatarVariant(v);
  }

  function login(email, admin) {
    const local = email.split("@")[0].split(/[._-]/)[0];
    const name = local.charAt(0).toUpperCase() + local.slice(1).toLowerCase();
    localStorage.setItem("sf_user", name);
    localStorage.setItem("sf_is_admin", admin ? "1" : "0");
    setUser(name);
    setIsAdmin(admin);
    navigate(admin ? "/admin" : "/");
  }
  function logout() {
    localStorage.removeItem("sf_user");
    localStorage.removeItem("sf_is_admin");
    setUser(null);
    setIsAdmin(false);
    navigate("/");
  }

  // Login gate: cubre también los deep links (al validar, la ruta actual se
  // renderiza tal cual, p. ej. /admin/dashboard).
  if (!user) return <LoginPage onLogin={login} />;

  return (
    <>
      {/* Workspace siempre montado: el chat, ventanas y estado del usuario
          sobreviven a la navegación al panel admin y de regreso. */}
      <div style={isAdminRoute ? { display: "none" } : undefined}>
        <Workspace
          user={user}
          onLogout={logout}
          avatarVariant={avatarVariant}
          onToggleAvatar={toggleAvatar}
          active={!isAdminRoute}
        />
      </div>

      {/* Rutas admin — se montan encima del workspace oculto. */}
      {isAdminRoute && (
        <Routes>
          <Route path="/admin" element={<AdminLayout user={user} onLogout={logout} />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="monitoring" element={<Monitoring />} />
            <Route path="scheduler" element={<SchedulerConsole />} />
            <Route path="work-queue" element={<OperationalWorkQueue />} />
            <Route path="activity" element={<PlatformActivity />} />
            <Route path="platform-health" element={<PlatformHealth />} />
            <Route path="configuration" element={<PlatformConfiguration />} />
            <Route path="configuration/monitoring" element={<MonitoringConfiguration />} />
            <Route path="configuration/ai" element={<AIConfiguration />} />
          </Route>
        </Routes>
      )}

      {/* Redirect de rutas desconocidas al workspace */}
      {!isAdminRoute && (
        <Routes>
          <Route path="/" element={isAdmin ? <Navigate to="/admin" replace /> : null} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </>
  );
}
