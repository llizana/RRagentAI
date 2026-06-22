import { useState } from "react";

export default function LoginPage({ onLogin }) {
  const [name, setName] = useState("");
  const [logoOk, setLogoOk] = useState(true);

  function submit(e) {
    e.preventDefault();
    const value = name.trim();
    if (!value) return;
    onLogin(value);
  }

  return (
    <div className="login">
      <form className="login-card" onSubmit={submit}>
        {logoOk ? (
          <img
            src="/logo.png"
            alt="Sales Force IA"
            className="login-logo"
            onError={() => setLogoOk(false)}
          />
        ) : (
          <div className="login-logo-fallback">
            <span className="lf-title">SALES FORCE IA</span>
            <span className="lf-sub">Retention &amp; Renewal Copilot</span>
          </div>
        )}

        <h1 className="login-title">Renewal &amp; Retention Agent</h1>
        <p className="login-sub muted">Ingresa tu nombre para comenzar la sesión de prueba</p>

        <label className="login-field">
          <span>Nombre</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tu nombre"
            autoFocus
          />
        </label>

        <button type="submit" className="primary login-btn" disabled={!name.trim()}>
          Entrar
        </button>

        <p className="login-foot muted small">
          Acceso de evaluación · tus comentarios son bienvenidos
        </p>
      </form>
    </div>
  );
}
