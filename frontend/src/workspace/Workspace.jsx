import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Window from "./Window.jsx";
import HomeWindow from "./HomeWindow.jsx";
import ClientesWindow from "./ClientesWindow.jsx";
import DetalleWindow from "./DetalleWindow.jsx";
import DataWindow from "./DataWindow.jsx";
import ConfigWindow from "./ConfigWindow.jsx";
import ConfirmModal from "./ConfirmModal.jsx";
import BubuAvatar from "../components/BubuAvatar.jsx";
import { getCustomers, claimCustomer, releaseCustomer } from "../api.js";
import { useLang } from "../i18n.jsx";

// Ancho del espacio reservado (dock) de BUBU a la izquierda del canvas.
const BUBU_W = 360;
// Tipos que abren maximizados (llenan el área a la derecha del dock).
const MAXIMIZE = new Set(["clientes", "detalle"]);

const DEFAULTS = {
  bubu: { title: "BUBU", x: 0, y: 0, w: BUBU_W, h: 600 },
  clientes: { title: "Clientes en riesgo", x: BUBU_W + 30, y: 24, w: 460, h: 560 },
  detalle: { title: "Detalle del cliente", x: BUBU_W + 40, y: 40, w: 760, h: 600 },
  data: { title: "Datos", x: BUBU_W + 24, y: 24, w: 460, h: 384 },
  config: { title: "Configuración", x: BUBU_W + 60, y: 80, w: 500, h: 540 },
};

export default function Workspace({ user, onLogout, onOpenAdmin, onOpenOps, avatarVariant, onToggleAvatar }) {
  const { t, lang, setLang } = useLang();
  const [windows, setWindows] = useState([{ id: "bubu", type: "bubu", ...DEFAULTS.bubu, z: 1, minimized: false, maximized: false, alwaysTop: true, dock: true, props: {} }]);
  const [customers, setCustomers] = useState([]);
  const [portfolioVersion, setPortfolioVersion] = useState(0);
  const [bubuW, setBubuW] = useState(BUBU_W); // ancho del dock (redimensionable)
  const [zoom, setZoom] = useState(100);
  const [confirm, setConfirm] = useState(null); // modal de confirmación
  const [theme, setTheme] = useState(() => localStorage.getItem("bubu_theme") || "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("bubu_theme", theme);
  }, [theme]);
  const z = useRef(1);
  const bump = () => (z.current += 1);

  // Recarga el portafolio (barra inferior) y avisa a las ventanas que listan
  // clientes (vía señal incremental) para que se refresquen.
  const reloadPortfolio = () => {
    getCustomers().then((d) => setCustomers(d.customers)).catch(() => {});
    setPortfolioVersion((v) => v + 1);
  };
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
      const isBubu = type === "bubu";
      let x = d.x, y = d.y;
      if (type === "data") {
        // ventanas de datos (pizarra): rejilla SIN solaparse para poder comparar
        // (2 columnas, envuelve a filas). Todas quedan visibles.
        const n = ws.filter((w) => w.type === "data").length;
        const cols = 2, gap = 14;
        x = d.x + (n % cols) * (d.w + gap);
        y = d.y + Math.floor(n / cols) * (d.h + gap);
      } else {
        const off = (ws.length % 6) * 22;
        x = d.x + off; y = d.y + off;
      }
      return [...ws, { id: key, type, title: props.title ?? d.title, x, y, w: d.w, h: d.h, z: nz, minimized: false, maximized: MAXIMIZE.has(type), alwaysTop: isBubu, dock: isBubu, props }];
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

  // Deep-link desde el Operational Work Queue (Operations Center): abre el
  // detalle o el chat del cliente y limpia el estado para no reabrirlo.
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const oc = location.state?.openCustomer;
    if (!oc) return;
    if (oc.view === "chat") open("bubu");
    else openDetalle(oc.id, oc.name);
    navigate(".", { replace: true, state: null });
  }, [location.state]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mi portafolio = clientes asignados a mí. El dashboard muestra todos.
  const myCustomers = customers.filter((c) => c.assigned_to === user);

  // Tomar un cliente (asignarlo a mi portafolio).
  async function claim(id) {
    try { await claimCustomer(id, user); reloadPortfolio(); }
    catch (e) { setConfirm({ title: t("modal.unavailable"), message: e.message, confirmLabel: t("modal.understood"), hideCancel: true, onConfirm: () => setConfirm(null) }); }
  }
  // Soltar un cliente (liberarlo; su historial permanece en la BD).
  function release(id, name) {
    setConfirm({
      title: t("modal.release.title"),
      message: t("modal.release.msg", { name }),
      confirmLabel: t("modal.release.confirm"),
      cancelLabel: t("modal.cancel"),
      danger: true,
      onConfirm: async () => {
        setConfirm(null);
        try { await releaseCustomer(id); reloadPortfolio(); } catch { /* noop */ }
      },
    });
  }

  // BUBU "ocupa su espacio" cuando está abierto, no minimizado y no maximizado.
  const bubuDocked = windows.some((w) => w.id === "bubu" && !w.minimized && !w.maximized);
  const dockLeft = bubuDocked ? bubuW : 0;

  // Cliente "en foco" = la ventana de detalle abierta más al frente (mayor z).
  // BUBU lo usa como contexto para no tener que repetir el nombre.
  const activeCustomerId = windows
    .filter((w) => w.type === "detalle" && !w.minimized)
    .sort((a, b) => b.z - a.z)[0]?.props?.id ?? null;

  function content(w) {
    switch (w.type) {
      case "bubu": return <HomeWindow user={user} avatarVariant={avatarVariant} onOpen={open} onPortfolioChange={reloadPortfolio} activeCustomerId={activeCustomerId} />;
      case "clientes": return <ClientesWindow onOpenDetalle={openDetalle} reloadSignal={portfolioVersion} currentUser={user} onClaim={claim} onRelease={release} />;
      case "detalle": return <DetalleWindow id={w.props.id} onOpen={open} user={user} assignedTo={customers.find((c) => c.id === w.props.id)?.assigned_to} />;
      case "data": return <DataWindow id={w.props.id} view={w.props.view} />;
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
            <span className="muted small">{t("app.subtitle")}</span>
          </div>
        </div>
        <nav className="ws-topnav">
          <button onClick={() => open("clientes")}>{t("nav.dashboard")}</button>
          <button onClick={() => open("bubu")}>{t("nav.chat")}</button>
          <button onClick={onOpenAdmin}>{t("nav.admin")}</button>
          <button onClick={onOpenOps}>{t("ops.open")}</button>
        </nav>
        <div className="ws-top-icons">
          <button className="icon-btn lang-btn" onClick={() => setLang(lang === "es" ? "en" : "es")} title={t("top.language")}>{lang === "es" ? "EN" : "ES"}</button>
          <button className="icon-btn" onClick={() => setTheme((th) => (th === "dark" ? "light" : "dark"))} title={t("top.theme")}>
            {theme === "dark" ? (
              <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><circle cx="8" cy="8" r="3" /><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" /></svg>
            ) : (
              <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor"><path d="M6.2 1.6A6.4 6.4 0 1 0 14.4 9.8 5 5 0 0 1 6.2 1.6Z" /></svg>
            )}
          </button>
          <button className="icon-btn" title={t("top.notifications")} aria-label={t("top.notifications")}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
          </button>
          <button className={`icon-btn${hasWin("config") ? " active" : ""}`} onClick={() => open("config")} title={t("top.config")} aria-label={t("top.config")}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
          </button>
          <button className="avatar-chip" onClick={onLogout} title={t("top.logout")}>{(user?.[0] ?? "?").toUpperCase()}</button>
        </div>
      </header>

      <div className="ws-body">
        <aside className="ws-sidebar">
          <button className={`ws-bubu-icon${hasWin("bubu") ? " active" : ""}`} onClick={() => open("bubu")} aria-label="BUBU">
            <BubuAvatar state="idle" size={32} variant={avatarVariant} />
            {hasWin("bubu") && <span className="nav-dot" />}
          </button>
          <button className={hasWin("clientes") ? "active" : ""} onClick={() => open("clientes")} aria-label={t("side.clientes")}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9.5" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
            {hasWin("clientes") && <span className="nav-dot" />}
          </button>
          <button aria-label={t("side.search")}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
          </button>
          <button aria-label={t("side.portfolios")}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.4" /><rect x="14" y="3" width="7" height="7" rx="1.4" /><rect x="3" y="14" width="7" height="7" rx="1.4" /><rect x="14" y="14" width="7" height="7" rx="1.4" /></svg>
          </button>
          <button onClick={onOpenAdmin} aria-label={t("side.admin")}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2 4 5v6c0 5 3.5 8 8 11 4.5-3 8-6 8-11V5l-8-3Z" /><path d="M9 12l2 2 4-4" /></svg>
          </button>
        </aside>

        <main className="ws-canvas">
          {windows.some((w) => w.type === "data" && !w.minimized) && (
            <span className="ws-pizarra-caption">▤ PIZARRA DE INVESTIGACIÓN</span>
          )}
          <div className="ws-zoomlayer" style={{ transform: `scale(${zoom / 100})`, width: `${10000 / zoom}%`, height: `${10000 / zoom}%` }}>
            {(() => {
              const dws = windows.filter((w) => w.type === "data" && !w.minimized);
              if (dws.length < 2) return null;
              return (
                <svg className="ws-links" width="100%" height="100%">
                  {dws.slice(1).map((w, i) => {
                    const p = dws[i];
                    const x1 = p.x + p.w, y1 = p.y + p.h / 2;
                    const x2 = w.x, y2 = w.y + w.h / 2;
                    return <path key={w.id} className="ws-link" d={`M${x1},${y1} C${x1 + 40},${y1} ${x2 - 40},${y2} ${x2},${y2}`} />;
                  })}
                </svg>
              );
            })()}
            {windows.map((w) => (
              <Window key={w.id} win={w} dockW={bubuW} dockLeft={dockLeft} scale={zoom / 100} onFocus={focus} onClose={close} onMinimize={minimize} onToggleMax={toggleMax} onMove={move} onResize={resize} onResizeDock={setBubuW}>
                {content(w)}
              </Window>
            ))}
          </div>
        </main>
      </div>

      <footer className="ws-bottombar">
        <span className="ws-bar-label">
          <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M1.8 4.2a1 1 0 0 1 1-1h3l1.3 1.4h5.1a1 1 0 0 1 1 1v5.8a1 1 0 0 1-1 1H2.8a1 1 0 0 1-1-1V4.2Z" /></svg>
          {t("portfolio.title")}
        </span>
        <div className="ws-portfolios">
          {myCustomers.length === 0 && <span className="ws-portfolios-empty">{t("portfolio.empty")}</span>}
          {myCustomers.map((c) => (
            <div key={c.id} className={`ws-portfolio${hasWin(`detalle:${c.id}`) ? " active" : ""}`}>
              <button className="pf-open" onClick={() => openDetalle(c.id, c.customer_name)} title={t("portfolio.open", { name: c.customer_name })}>
                <span className={`pf-dot ${c.status.toLowerCase()}`} /> {c.customer_name}
              </button>
              <button className="pf-del" onClick={() => release(c.id, c.customer_name)} title={t("portfolio.release_tip")} aria-label={t("portfolio.release_tip")}>
                <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
              </button>
            </div>
          ))}
          <button className="ws-newpf" onClick={() => open("clientes")}>{t("portfolio.take")}</button>
        </div>
        {windows.some((w) => w.minimized) && (
          <div className="ws-minbar">
            {windows.filter((w) => w.minimized).map((w) => (
              <button key={w.id} className="ws-min" onClick={() => focus(w.id)} title={`${t("win.restore")} · ${w.title}`}>
                <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9.5l4-4 4 4" /></svg>
                <span className="ws-min-t">{w.title}</span>
              </button>
            ))}
          </div>
        )}
        <div className="ws-zoom">
          <button onClick={() => setZoom((v) => Math.max(70, v - 10))} title={t("zoom.out")}>−</button>
          <span className="muted small">{zoom}%</span>
          <button onClick={() => setZoom((v) => Math.min(130, v + 10))} title={t("zoom.in")}>+</button>
        </div>
      </footer>

      <ConfirmModal open={!!confirm} {...(confirm ?? {})} onCancel={() => setConfirm(null)} />
    </div>
  );
}
