import { useState } from "react";
import LoginPage from "./components/LoginPage.jsx";
import AdminApp from "./AdminApp.jsx";
import AdminLayout from "./components/AdminLayout/AdminLayout.jsx";
import Workspace from "./workspace/Workspace.jsx";

export default function App() {
  const [user, setUser] = useState(() => localStorage.getItem("sf_user"));
  const [mode, setMode] = useState("user");
  const [avatarVariant, setAvatarVariant] = useState(() => Number(localStorage.getItem("bubu_variant")) || 2);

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
    setMode("user");
  }

  if (!user) return <LoginPage onLogin={login} />;

  if (mode === "admin") {
    return <AdminApp currentUser={user} onBackToUser={() => setMode("user")} />;
  }

  // BUBU Operations Center: workspace administrativo independiente (EPIC-01).
  if (mode === "ops") {
    return <AdminLayout onBack={() => setMode("user")} />;
  }

  return (
    <Workspace
      user={user}
      onLogout={logout}
      onOpenAdmin={() => setMode("admin")}
      onOpenOps={() => setMode("ops")}
      avatarVariant={avatarVariant}
      onToggleAvatar={toggleAvatar}
    />
  );
}
