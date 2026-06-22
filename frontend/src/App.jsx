import { useState } from "react";
import LoginPage from "./components/LoginPage.jsx";
import Workspace from "./workspace/Workspace.jsx";

export default function App() {
  const [user, setUser] = useState(() => localStorage.getItem("sf_user"));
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
  }

  if (!user) return <LoginPage onLogin={login} />;

  return (
    <Workspace
      user={user}
      onLogout={logout}
      avatarVariant={avatarVariant}
      onToggleAvatar={toggleAvatar}
    />
  );
}
