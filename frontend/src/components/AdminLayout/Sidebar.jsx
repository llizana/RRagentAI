import { NavLink } from "react-router-dom";
import { useT } from "../../i18n.jsx";

/**
 * Barra lateral persistente del Operations Center.
 * Solo navegación: cada ítem es un NavLink a su ruta /admin/<slug>, por lo que
 * react-router resalta el activo, mantiene el historial (atrás/adelante) y evita
 * recargas. No contiene lógica de negocio.
 *
 * Iconos SVG (estilo Lucide, currentColor) para respetar tema y accesibilidad.
 */
const NAV = [
  {
    slug: "dashboard",
    labelKey: "ops.nav.dashboard",
    icon: <><rect x="3" y="3" width="7" height="9" rx="1.4" /><rect x="14" y="3" width="7" height="5" rx="1.4" /><rect x="14" y="12" width="7" height="9" rx="1.4" /><rect x="3" y="16" width="7" height="5" rx="1.4" /></>,
  },
  {
    slug: "monitoring",
    labelKey: "ops.nav.monitoring",
    icon: <><path d="M3 12h4l3 8 4-16 3 8h4" /></>,
  },
  {
    slug: "scheduler",
    labelKey: "ops.nav.scheduler",
    icon: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  },
  {
    slug: "work-queue",
    labelKey: "ops.nav.workqueue",
    icon: <><path d="M4 6h16M4 12h16M4 18h16" /><circle cx="2.5" cy="6" r="0.6" /></>,
  },
  {
    slug: "activity",
    labelKey: "ops.nav.activity",
    icon: <><path d="M4 6h16M4 12h16M4 18h10" /></>,
  },
  {
    slug: "platform-health",
    labelKey: "ops.nav.platform",
    icon: <><path d="M12 2 4 5v6c0 5 3.5 8 8 11 4.5-3 8-6 8-11V5l-8-3Z" /><path d="M9 12l2 2 4-4" /></>,
  },
  {
    slug: "configuration",
    labelKey: "ops.nav.configuration",
    icon: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></>,
  },
];

export default function Sidebar({ collapsed, onToggle }) {
  const t = useT();
  return (
    <nav className={`opsc-sidebar${collapsed ? " collapsed" : ""}`} aria-label={t("ops.title")}>
      <button
        type="button"
        className="opsc-sidebar-toggle"
        onClick={onToggle}
        aria-label={t(collapsed ? "ops.nav.expand" : "ops.nav.collapse")}
        aria-expanded={!collapsed}
        title={t(collapsed ? "ops.nav.expand" : "ops.nav.collapse")}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {collapsed
            ? <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>
            : <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>}
        </svg>
      </button>
      {NAV.map((item) => (
        <NavLink
          key={item.slug}
          to={`/admin/${item.slug}`}
          className={({ isActive }) => `opsc-sidebar-item${isActive ? " active" : ""}`}
          title={collapsed ? t(item.labelKey) : undefined}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {item.icon}
          </svg>
          <span>{t(item.labelKey)}</span>
        </NavLink>
      ))}
    </nav>
  );
}
