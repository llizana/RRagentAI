import { useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import LoginPage from "./components/LoginPage.jsx";
import AdminApp from "./AdminApp.jsx";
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
  const [avatarVariant, setAvatarVariant] = useState(() => Number(localStorage.getItem("bubu_variant")) || 2);
  const navigate = useNavigate();

  function toggleAvatar() {
    const v = Number(avatarVariant) === 1 ? 2 : 1;
    localStorage.setItem("bubu_variant", String(v));
    setAvatarVariant(v);
  }

  function login(name) {
    localStorage.setItem("sf_user", name);
    setUser(name);
  }
  function logout() {
    localStorage.removeItem("sf_user");
    setUser(null);
    navigate("/");
  }

  // Login gate: cubre también los deep links (al validar, la ruta actual se
  // renderiza tal cual, p. ej. /admin/dashboard).
  if (!user) return <LoginPage onLogin={login} />;

  return (
    <Routes>
      <Route
        path="/"
        element={
          <Workspace
            user={user}
            onLogout={logout}
            onOpenAdmin={() => navigate("/centro-bubu")}
            onOpenOps={() => navigate("/admin")}
            avatarVariant={avatarVariant}
            onToggleAvatar={toggleAvatar}
          />
        }
      />

      {/* Centro de BUBU (admin de pool preexistente) — ahora con URL propia. */}
      <Route path="/centro-bubu" element={<AdminApp currentUser={user} onBackToUser={() => navigate("/")} />} />

      {/* BUBU Operations Center (EPIC-01): shell + páginas anidadas. */}
      <Route path="/admin" element={<AdminLayout onBack={() => navigate("/")} />}>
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

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
