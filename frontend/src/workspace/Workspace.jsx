import { useEffect, useRef, useState } from "react";
import Window from "./Window.jsx";
import HomeWindow from "./HomeWindow.jsx";
import ClientesWindow from "./ClientesWindow.jsx";
import DetalleWindow from "./DetalleWindow.jsx";
import DataWindow from "./DataWindow.jsx";
import ConfigWindow from "./ConfigWindow.jsx";
import ProviderSwitch from "../components/ProviderSwitch.jsx";
import BubuAvatar from "../components/BubuAvatar.jsx";
import { getCustomers } from "../api.js";

// Ancho del espacio reservado (dock) de BUBU a la izquierda del canvas.
const BUBU_W = 360;

const DEFAULTS = {
  bubu: { title: "BUBU", x: 0, y: 0, w: BUBU_W, h: 600 },
  clientes: { title: "Clientes en riesgo", x: BUBU_W + 30, y: 24, w: 460, h: 560 },
  detalle: { title: "Detalle del cliente", x: BUBU_W + 40, y: 40, w: 760, h: 600 },
  consumo: { title: "Consumo", x: BUBU_W + 30, y: 340, w: 440, h: 320 },
  facturacion: { title: "Facturación", x: BUBU_W + 70, y: 360, w: 450, h: 340 },
  timeline: { title: "Timeline", x: BUBU_W + 110, y: 340, w: 450, h: 360 },
  config: { title: "Configuración", x: BUBU_W + 60, y: 80, w: 500, h: 540 },
};

export default function Workspace({ user, onLogout, avatarVariant, onToggleAvatar }) {
  const [windows, setWindows] = useState([{ id: "bubu", type: "bubu", ...DEFAULTS.bubu, z: 1, minimized: false, maximized: false, alwaysTop: true, dock: true, props: {} }]);
  const [customers, setCustomers] = useState([]);
  const [zoom, setZoom] = useState(100);
  const z = useRef(1);
  const bump = () => (z.current += 1);

  useEffect(() => { getCustomers().then((d) => setCustomers(d.customers)).catch(() => {}); }, []);

  function open(type, props = {}, key = type) {
    setWindows((ws) => {
      const i = ws.findIndex((w) => w.id === key);
      const nz = bump();
      if (i >= 0) {
        const copy = [...ws];
        copy[i] = { ...copy[i], minimized: false, z: nz, props: { ...copy[i].props, ...props } };
        return copy;
      }
      const d = DEFAULTS[type] ?? { title: props.title ?? type, x: BUBU_W + 40, y: 70, w: 480, h: 560 };
      const off = (ws.length % 6) * 22;
      const isBubu = type === "bubu";
      return [...ws, { id: key, type, title: props.title ?? d.title, x: d.x + off, y: d.y + off, w: d.w, h: d.h, z: nz, minimized: false, maximized: !isBubu, alwaysTop: isBubu, dock: isBubu, props }];
    });
  }
  const focus = (id) => setWindows((ws) => ws.map((w) => (w.id === id ? { ...w, z: bump(), minimized: false } : w)));
  const close = (id) => setWindows((ws) => ws.filter((w) => w.id !== id));
  const minimize = (id) => setWindows((ws) => ws.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
  const toggleMax = (id) => setWindows((ws) => ws.map((w) => (w.id === id ? { ...w, maximized: !w.maximized, z: bump() } : w)));
  const move = (id, x, y) => setWindows((ws) => ws.map((w) => (w.id === id ? { ...w, x, y } : w)));
  const resize = (id, w, h) => setWindows((ws) => ws.map((x) => (x.id === id ? { ...x, w, h } : x)));

  const openDetalle = (id, name) => open("detalle", { id, title: name }, `detalle:${id}`);
  const hasWin = (id) => windows.some((w) => w.id === id && !w.minimized);

  // BUBU "ocupa su espacio" cuando está abierto, no minimizado y no maximizado.
  const bubuDocked = windows.some((w) => w.id === "bubu" && !w.minimized && !w.maximized);
  const dockLeft = bubuDocked ? BUBU_W : 0;

  function content(w) {
    switch (w.type) {
      case "bubu": return <HomeWindow user={user} avatarVariant={avatarVariant} onOpen={open} />;
      case "clientes": return <ClientesWindow onOpenDetalle={openDetalle} />;
      case "detalle": return <DetalleWindow id={w.props.id} />;
      case "consumo": return <DataWindow id={w.props.id} view="consumo" />;
      case "facturacion": return <DataWindow id={w.props.id} view="facturacion" />;
      case "timeline": return <DataWindow id={w.props.id} view="timeline" />;
      case "config": return <ConfigWindow />;
      default: return null;
    }
  }

  return (
    <div className="ws">
      <header className="ws-topbar">
        <div className="ws-brand">
          <img src="/logo.png" className="ws-brand-logo" alt="Sales Force IA" />
          <div className="ws-brand-text">
            <strong>Renewal &amp; Retention Agent</strong>
            <span className="muted small">Monitoreo de salud y retención de clientes</span>
          </div>
        </div>
        <div className="ws-top-model">
          <ProviderSwitch />
        </div>
        <nav className="ws-topnav">
          <button onClick={() => open("clientes")}>Dashboard</button>
          <button onClick={() => open("clientes")}>Salud del cliente</button>
          <button onClick={() => open("bubu")}>Chat</button>
        </nav>
        <div className="ws-top-icons">
          <button className="icon-btn" title="Notificaciones">🔔</button>
          <button className={`icon-btn${hasWin("config") ? " active" : ""}`} onClick={() => open("config")} title="Configuración">⚙</button>
          <button className="avatar-chip" onClick={onLogout} title="Cerrar sesión">{(user?.[0] ?? "?").toUpperCase()}</button>
        </div>
      </header>

      <div className="ws-body">
        <aside className="ws-sidebar">
          <button className={`ws-bubu-icon${hasWin("bubu") ? " active" : ""}`} onClick={() => open("bubu")} aria-label="BUBU">
            <BubuAvatar state="idle" size={32} variant={avatarVariant} />
            {hasWin("bubu") && <span className="nav-dot" />}
          </button>
          <button className={hasWin("clientes") ? "active" : ""} onClick={() => open("clientes")} aria-label="Clientes en riesgo">☷{hasWin("clientes") && <span className="nav-dot" />}</button>
          <button aria-label="Buscar">⌕</button>
          <button aria-label="Portafolios">▦</button>
          <button aria-label="Analítica">◔</button>
        </aside>

        <main className="ws-canvas">
          {windows.map((w) => (
            <Window key={w.id} win={w} dockW={BUBU_W} dockLeft={dockLeft} onFocus={focus} onClose={close} onMinimize={minimize} onToggleMax={toggleMax} onMove={move} onResize={resize}>
              {content(w)}
            </Window>
          ))}
        </main>
      </div>

      <footer className="ws-bottombar">
        <span className="ws-bar-label">MIS PORTAFOLIOS / INVESTIGACIONES</span>
        <div className="ws-portfolios">
          {customers.map((c) => (
            <button key={c.id} className={`ws-portfolio${hasWin(`detalle:${c.id}`) ? " active" : ""}`} onClick={() => openDetalle(c.id, c.customer_name)}>
              <span className={`pf-dot ${c.status.toLowerCase()}`} /> {c.customer_name}
            </button>
          ))}
          <button className="ws-newpf">+ Nuevo portafolio</button>
        </div>
        <div className="ws-zoom">
          {windows.filter((w) => w.minimized).map((w) => (
            <button key={w.id} className="ws-min" onClick={() => focus(w.id)} title="Restaurar">↥ {w.title}</button>
          ))}
          <button onClick={() => setZoom((v) => Math.max(70, v - 10))} title="Alejar">−</button>
          <span className="muted small">{zoom}%</span>
          <button onClick={() => setZoom((v) => Math.min(130, v + 10))} title="Acercar">+</button>
        </div>
      </footer>
    </div>
  );
}
